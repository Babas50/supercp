// Tests du puzzle : découpe, encoches, placement des pièces, choix des images.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LARGEUR,
  HAUTEUR,
  GRILLES,
  SCENES_RECENTES,
  creerPuzzle,
  cadrePiece,
  cheminPiece,
  caseSousPoint,
  deposerPiece,
  puzzleFini,
  tirerScene,
} from "../src/js/moteur/puzzle.js";
import { SCENES_PUZZLE, nomScene } from "../src/js/donnees/puzzle.js";

// Hasard prévisible : suite de nombres qui revient en boucle.
const suite = (...nombres) => {
  let i = 0;
  return () => nombres[i++ % nombres.length];
};

test("6, 9 puis 12 pièces selon le niveau", () => {
  assert.equal(creerPuzzle(1).bac.length, 6);
  assert.equal(creerPuzzle(2).bac.length, 9);
  assert.equal(creerPuzzle(3).bac.length, 12);
  assert.throws(() => creerPuzzle(4));
});

test("le bac contient chaque pièce une fois, et aucune n'est posée au départ", () => {
  for (const niveau of [1, 2, 3]) {
    const p = creerPuzzle(niveau);
    assert.deepEqual([...p.bac].sort((a, b) => a - b), [...p.posees.keys()]);
    assert.ok(p.posees.every((x) => x === false));
  }
});

test("chaque bord intérieur a une encoche (+1 ou -1)", () => {
  const p = creerPuzzle(3);
  assert.equal(p.horizontaux.length, GRILLES[3].lignes - 1);
  assert.equal(p.verticaux[0].length, GRILLES[3].colonnes - 1);
  for (const sens of [...p.horizontaux.flat(), ...p.verticaux.flat()]) assert.ok(sens === 1 || sens === -1);
});

test("contour d'une pièce : chemin fermé, sans valeur manquante, dans son cadre", () => {
  for (const niveau of [1, 2, 3]) {
    const p = creerPuzzle(niveau);
    for (let k = 0; k < p.posees.length; k++) {
      const d = cheminPiece(p, k);
      assert.match(d, /^M[\d.]+ [\d.]+.*Z$/);
      assert.doesNotMatch(d, /NaN|undefined/);
      const c = cadrePiece(p, k);
      const nombres = d.match(/-?[\d.]+/g).map(Number);
      for (let i = 0; i < nombres.length; i += 2) {
        assert.ok(nombres[i] >= c.x - 0.5 && nombres[i] <= c.x + c.l + 0.5, `x hors du cadre (pièce ${k})`);
        assert.ok(nombres[i + 1] >= c.y - 0.5 && nombres[i + 1] <= c.y + c.h + 0.5, `y hors du cadre (pièce ${k})`);
      }
    }
  }
});

test("les bords de l'image sont droits : aucune bosse ne dépasse de l'image", () => {
  const p = creerPuzzle(3);
  for (let k = 0; k < p.posees.length; k++) {
    const nombres = cheminPiece(p, k).match(/-?[\d.]+/g).map(Number);
    for (let i = 0; i < nombres.length; i += 2) {
      assert.ok(nombres[i] >= 0 && nombres[i] <= LARGEUR);
      assert.ok(nombres[i + 1] >= 0 && nombres[i + 1] <= HAUTEUR);
    }
  }
});

test("deux pièces voisines s'emboîtent : la bosse de l'une est le creux de l'autre", () => {
  // Bord vertical tiré à +1 : la pièce de gauche a une bosse à droite.
  const p = creerPuzzle(1, suite(0.9));
  const gauche = cheminPiece(p, 0);
  const droite = cheminPiece(p, 1);
  // La bosse de la pièce 0 dépasse x = 400 ; la pièce 1 se creuse vers l'intérieur (x > 400).
  const xs = (d) => d.match(/-?[\d.]+/g).map(Number).filter((_, i) => i % 2 === 0);
  assert.ok(Math.max(...xs(gauche)) > 400);
  assert.ok(Math.min(...xs(droite)) >= 400);
});

test("case sous un point de l'image", () => {
  const p = creerPuzzle(3); // 4 colonnes de 300, 3 lignes de 300
  assert.equal(caseSousPoint(p, 10, 10), 0);
  assert.equal(caseSousPoint(p, 1190, 10), 3);
  assert.equal(caseSousPoint(p, 310, 310), 5);
  assert.equal(caseSousPoint(p, 1199, 899), 11);
  assert.equal(caseSousPoint(p, -1, 10), null);
  assert.equal(caseSousPoint(p, 10, 900), null);
  assert.equal(caseSousPoint(p, NaN, 10), null);
});

test("pièce sur la bonne case : posée, +1 étoile, retirée du bac", () => {
  const p = creerPuzzle(1);
  const r = deposerPiece(p, 2, 2);
  assert.deepEqual(r, { type: "bonne", etoiles: 1 });
  assert.equal(p.posees[2], true);
  assert.ok(!p.bac.includes(2));
  // Déjà posée : ignorée.
  assert.equal(deposerPiece(p, 2, 2).type, "ignore");
});

test("mauvaise case, case occupée ou hors de l'image : la pièce reste dans le bac, sans étoile", () => {
  const p = creerPuzzle(1);
  deposerPiece(p, 0, 0);
  assert.deepEqual(deposerPiece(p, 1, 3), { type: "mauvaise", etoiles: 0 });
  assert.deepEqual(deposerPiece(p, 1, 0), { type: "occupee", etoiles: 0 });
  assert.deepEqual(deposerPiece(p, 1, null), { type: "dehors", etoiles: 0 });
  assert.equal(p.posees[1], false);
  assert.ok(p.bac.includes(1));
});

test("la dernière pièce bien placée finit le puzzle", () => {
  const p = creerPuzzle(2);
  for (let k = 0; k < 8; k++) assert.equal(deposerPiece(p, k, k).type, "bonne");
  assert.equal(puzzleFini(p), false);
  assert.deepEqual(deposerPiece(p, 8, 8), { type: "fini", etoiles: 1 });
  assert.equal(puzzleFini(p), true);
  assert.equal(p.bac.length, 0);
});

// ---------- Les images ----------

test("au moins 12 animaux et 2 dinosaures, chacun avec un paysage", () => {
  const animaux = SCENES_PUZZLE.filter((s) => !s.dino);
  const dinos = SCENES_PUZZLE.filter((s) => s.dino);
  assert.ok(animaux.length >= 12, `${animaux.length} animaux`);
  assert.ok(dinos.length >= 2, `${dinos.length} dinosaures`);
  for (const s of SCENES_PUZZLE) assert.ok(s.decor, s.id);
});

test("identifiants uniques et noms bien écrits", () => {
  const ids = SCENES_PUZZLE.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const s of SCENES_PUZZLE) {
    assert.ok(["le", "la", "l'"].includes(s.article), s.id);
    assert.ok(s.syllabes.length >= 1 && s.syllabes.every((x) => /^[a-zàâçéèêëîïôûù]+$/.test(x)), s.id);
  }
  assert.equal(nomScene(SCENES_PUZZLE.find((s) => s.id === "lion")), "le lion");
  assert.equal(nomScene(SCENES_PUZZLE.find((s) => s.id === "elephant")), "l'éléphant");
});

test("chaque dessin est un SVG complet, sans valeur manquante ni lien externe", () => {
  const idsDegrades = new Set();
  for (const s of SCENES_PUZZLE) {
    const svg = s.dessin();
    assert.ok(svg.length > 1000, s.id);
    assert.doesNotMatch(svg, /undefined|NaN|null/, s.id);
    // Rien à télécharger : le puzzle marche sans connexion.
    assert.doesNotMatch(svg, /https?:|<image|<script|href=/i, s.id);
    // Balises équilibrées (repère simple).
    const ouvrantes = (svg.match(/<(g|defs|linearGradient)\b/g) || []).length;
    const fermantes = (svg.match(/<\/(g|defs|linearGradient)>/g) || []).length;
    assert.equal(ouvrantes, fermantes, s.id);
    // Un dégradé = un identifiant unique dans toute l'appli.
    for (const [, id] of svg.matchAll(/<linearGradient id="([^"]+)"/g)) {
      assert.ok(id.startsWith(`pz-${s.id}-`), `${s.id} : identifiant ${id}`);
      assert.ok(!idsDegrades.has(id), `identifiant en double : ${id}`);
      idsDegrades.add(id);
    }
  }
});

test("tirage : jamais une image récente, jamais deux dinosaures de suite", () => {
  const recentes = [];
  let dinosDeSuite = 0;
  let dinos = 0;
  for (let i = 0; i < 500; i++) {
    const s = tirerScene(SCENES_PUZZLE, recentes);
    assert.ok(!recentes.slice(-SCENES_RECENTES).includes(s.id), `${s.id} revient trop vite`);
    dinosDeSuite = s.dino ? dinosDeSuite + 1 : 0;
    assert.ok(dinosDeSuite <= 1, "deux dinosaures de suite");
    if (s.dino) dinos++;
    recentes.push(s.id);
  }
  // De temps en temps : ni jamais, ni trop souvent.
  assert.ok(dinos > 30 && dinos < 160, `${dinos} dinosaures sur 500`);
});

test("tirage : un dinosaure quand le hasard le demande", () => {
  assert.ok(tirerScene(SCENES_PUZZLE, [], suite(0)).dino);
  assert.ok(!tirerScene(SCENES_PUZZLE, [], suite(0.99)).dino);
  // Après un dinosaure, jamais un deuxième, même si le hasard le demande.
  assert.ok(!tirerScene(SCENES_PUZZLE, ["triceratops"], suite(0)).dino);
});
