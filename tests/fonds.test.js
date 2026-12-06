// Tests des fonds animés des activités.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FONDS } from "../src/js/fonds.js";

// Toutes les activités ont un décor, sauf L'heure (qui a son ciel).
const ACTIVITES = ["lettres", "chiffres", "mots", "phrases", "additions", "soustractions", "anglais", "memory", "dictee", "formes", "calendrier", "ecriture"];

test("chaque activité (sauf L'heure) et l'album ont un fond", () => {
  for (const id of [...ACTIVITES, "album"]) assert.ok(FONDS[id], `fond manquant : ${id}`);
  assert.equal(FONDS.heure, undefined);
});

test("chaque fond fabrique un décor complet, sans valeur manquante", () => {
  for (const [id, fond] of Object.entries(FONDS)) {
    const html = fond.dessiner();
    assert.ok(html.length > 100, id);
    assert.doesNotMatch(html, /undefined|NaN|null/, id);
    assert.match(fond.teinte, /^#[0-9a-f]{6}$/, id);
  }
});

test("décor léger : peu d'éléments par écran", () => {
  for (const [id, fond] of Object.entries(FONDS)) {
    // Éléments animés principaux (les balises ouvrantes de premier rang suffisent comme repère).
    const elements = (fond.dessiner().match(/<(span|svg|div)\b/g) || []).length;
    assert.ok(elements <= 40, `${id} : ${elements} éléments`);
  }
});

test("décor jamais cliquable : aucun bouton ni lien", () => {
  for (const [id, fond] of Object.entries(FONDS)) {
    assert.doesNotMatch(fond.dessiner(), /<(button|a|input)\b|onclick/i, id);
  }
});
