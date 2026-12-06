// Tests de l'activité Écriture : modèles cursifs et vérification du tracé.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  lireChemin,
  reperes,
  espacer,
  longueur,
  distance,
  verifierTrait,
  couvertureOrdonnee,
  choisirContact,
} from "../src/js/moteur/trace.js";
import { genererEcriture, modeleMot, LIGNES } from "../src/js/matieres/ecriture.js";
import { cadrage, limiterEchelle } from "../src/js/ecriture.js";
import {
  LETTRES_CURSIVES,
  LETTRES_NIVEAU_1,
  LETTRES_NIVEAU_2,
  MOTS_ECRITURE,
} from "../src/js/donnees/cursive.js";
import { TOLERANCE_PX, HAUTEUR_LETTRE_MAX_PX } from "../src/js/moteur/reglages-ecriture.js";
import { sansRepetition } from "../src/js/moteur/question.js";

// Tolérances réalistes en unités du modèle : la tolérance en px divisée par
// l'échelle (px par unité). Lettre seule : 1,5 px par unité au plus ; mot : souvent 1.
const TOLERANCES = [TOLERANCE_PX[1] / 1.5, TOLERANCE_PX[2] / 1.5, TOLERANCE_PX[3] / 1];

// Tracé d'enfant imité : décalage constant, tremblement lent et petit bruit.
// "decalage" et "tremblement" sont en fraction de la tolérance.
function imiter(points, tolerance, { decalage = 0, tremblement = 0, graine = 7 } = {}) {
  let s = graine;
  const bruit = () => (s = (s * 16807) % 2147483647) / 2147483647 - 0.5;
  return espacer(points, 3).map((p, i) => ({
    x: p.x + tolerance * (decalage + tremblement * Math.sin(i / 7) + 0.15 * bruit()),
    y: p.y + tolerance * (decalage / 2 + tremblement * Math.cos(i / 9) + 0.15 * bruit()),
  }));
}

const TOUS_LES_TEXTES = [...Object.keys(LETTRES_CURSIVES), ...MOTS_ECRITURE];

// ---------- Lecture des chemins ----------

test("lecture d'un chemin : lignes et courbes, point seul", () => {
  const segments = lireChemin("M0 0 L10 0 C10 5 20 5 20 0 Q25 -5 30 0");
  assert.deepEqual(segments.map((s) => s.type), ["L", "C", "Q"]);
  assert.deepEqual(segments[2].points.at(-1), { x: 30, y: 0 });
  const point = lireChemin("M37 -150");
  assert.equal(point.length, 1);
  assert.equal(longueur(reperes("M37 -150")), 0);
});

test("chemin mal écrit : erreur claire", () => {
  assert.throws(() => lireChemin("L10 0"), /sans commande|sans point de départ/);
  assert.throws(() => lireChemin(""), /vide/);
});

test("repères régulièrement espacés, du début à la fin du trait", () => {
  const r = reperes("M0 0 L120 0", 12);
  assert.equal(r.length, 11);
  assert.deepEqual(r[0], { x: 0, y: 0 });
  assert.deepEqual(r.at(-1), { x: 120, y: 0 });
  for (let k = 1; k < r.length; k++) assert.ok(Math.abs(distance(r[k - 1], r[k]) - 12) < 1e-9);
});

// ---------- Modèles des lettres et des mots ----------

test("chaque lettre : attaque en (0, 0), sortie sur la ligne en (largeur, 0)", () => {
  for (const [lettre, modele] of Object.entries(LETTRES_CURSIVES)) {
    const r = reperes(modele.traits[0]);
    assert.ok(distance(r[0], { x: 0, y: 0 }) < 0.01, `${lettre} : départ ${JSON.stringify(r[0])}`);
    const fin = r.at(-1);
    assert.ok(Math.abs(fin.x - modele.largeur) < 4, `${lettre} : fin en x = ${fin.x}`);
    if (modele.sortieHaute) assert.ok(fin.y < -60, `${lettre} : sortie haute attendue`);
    else assert.ok(Math.abs(fin.y) < 4, `${lettre} : sortie sur la ligne attendue, y = ${fin.y}`);
  }
});

test("les modèles restent entre le haut et le bas du cahier", () => {
  for (const texte of TOUS_LES_TEXTES) {
    for (const trait of modeleMot(texte).traits) {
      for (const p of trait.reperes) {
        assert.ok(p.y >= LIGNES.haut - 10 && p.y <= LIGNES.bas + 10, `${texte} : y = ${p.y}`);
      }
    }
  }
});

test("toutes les lettres de l'alphabet ont un modèle", () => {
  assert.equal(LETTRES_NIVEAU_2.length, 26);
  for (const l of LETTRES_NIVEAU_1) assert.ok(LETTRES_CURSIVES[l], l);
});

test("mots : uniquement des lettres connues, aucune lettre à sortie haute au milieu", () => {
  for (const mot of MOTS_ECRITURE) {
    const lettres = [...mot];
    for (const l of lettres) assert.ok(LETTRES_CURSIVES[l], `${mot} : lettre ${l}`);
    for (const l of lettres.slice(0, -1)) assert.ok(!LETTRES_CURSIVES[l].sortieHaute, `${mot} : ${l} au milieu`);
  }
});

test("un mot s'écrit d'un seul trait, puis les points et les barres", () => {
  const lit = modeleMot("lit");
  assert.equal(lit.traits.length, 3); // le mot attaché, le point du i, la barre du t
  const principal = lit.traits[0].reperes;
  // Trait continu : aucun saut entre deux repères.
  for (let k = 1; k < principal.length; k++) assert.ok(distance(principal[k - 1], principal[k]) < 13);
  assert.equal(longueur(lit.traits[1].reperes), 0); // point du i
  assert.ok(lit.traits[2].reperes[0].x > LETTRES_CURSIVES.l.largeur); // barre du t, après le l et le i
  assert.equal(lit.largeur, 75 + 65 + 70);
});

test("lettre inconnue refusée", () => {
  assert.throws(() => modeleMot("é"), /Pas de modèle/);
});

// ---------- Vérification : les bons tracés passent ----------

test("le tracé exact de chaque trait est accepté", () => {
  for (const tolerance of TOLERANCES) {
    for (const texte of TOUS_LES_TEXTES) {
      for (const trait of modeleMot(texte).traits) {
        const r = verifierTrait(trait.reperes, trait.reperes, tolerance);
        assert.ok(r.ok, `${texte} (tolérance ${tolerance}) : ${r.raison}`);
      }
    }
  }
});

test("tracé imprécis mais correct (à côté, tremblant) : accepté", () => {
  const cas = [
    { decalage: 0.5, tremblement: 0.3 }, // trace parallèle, à côté des pointillés
    { decalage: 0.3, tremblement: 0.5 }, // main qui tremble
  ];
  for (const tolerance of TOLERANCES) {
    for (const texte of TOUS_LES_TEXTES) {
      for (const trait of modeleMot(texte).traits) {
        if (trait.reperes.length === 1) continue; // les points sont testés à part
        for (const options of cas) {
          const r = verifierTrait(imiter(trait.reperes, tolerance, options), trait.reperes, tolerance);
          assert.ok(r.ok, `${texte} ${JSON.stringify(options)} (tolérance ${tolerance}) : ${r.raison}`);
        }
      }
    }
  }
});

test("geste rapide (peu de points) : accepté", () => {
  const modele = modeleMot("e").traits[0].reperes;
  const rapide = modele.filter((_, k) => k % 4 === 0 || k === modele.length - 1);
  assert.ok(verifierTrait(rapide, modele, 25).ok);
});

test("point du i : toucher près du point suffit, même en glissant un peu", () => {
  const point = modeleMot("i").traits[1].reperes;
  const p = point[0];
  assert.ok(verifierTrait([{ x: p.x + 10, y: p.y - 8 }], point, 25).ok);
  assert.ok(verifierTrait([{ x: p.x, y: p.y }, { x: p.x + 15, y: p.y + 5 }], point, 25).ok);
  assert.equal(verifierTrait([{ x: p.x + 80, y: p.y }], point, 25).raison, "ecart");
  // Un long trait n'est pas un point.
  assert.ok(!verifierTrait([{ x: p.x - 60, y: p.y }, { x: p.x + 60, y: p.y }], point, 25).ok);
});

// ---------- Vérification : les mauvais tracés sont refusés ----------

test("tracé à l'envers : refusé, raison « sens »", () => {
  for (const lettre of LETTRES_NIVEAU_1) {
    const modele = modeleMot(lettre).traits[0].reperes;
    const r = verifierTrait([...modele].reverse(), modele, 25);
    assert.equal(r.raison, "sens", lettre);
  }
});

test("barre du t de droite à gauche : refusée", () => {
  const barre = modeleMot("t").traits[1].reperes;
  assert.equal(verifierTrait([...barre].reverse(), barre, 25).raison, "sens");
});

test("départ ailleurs qu'au point vert : refusé, raison « depart »", () => {
  const modele = modeleMot("l").traits[0].reperes;
  const r = verifierTrait(modele.slice(Math.floor(modele.length / 2)), modele, 25);
  assert.equal(r.raison, "depart");
});

test("tracé arrêté à mi-chemin : refusé, raison « incomplet »", () => {
  for (const lettre of ["l", "e", "a", "u"]) {
    const modele = modeleMot(lettre).traits[0].reperes;
    const r = verifierTrait(modele.slice(0, Math.floor(modele.length / 2)), modele, 25);
    assert.equal(r.raison, "incomplet", lettre);
  }
});

test("raccourci en ligne droite du départ à l'arrivée : refusé", () => {
  for (const lettre of ["e", "l", "a", "o", "c", "u"]) {
    const modele = modeleMot(lettre).traits[0].reperes;
    const droite = espacer([modele[0], modele.at(-1)], 4);
    assert.ok(!verifierTrait(droite, modele, 25).ok, lettre);
  }
});

test("gribouillis sur toute la zone : refusé", () => {
  const modele = modeleMot("a").traits[0].reperes;
  const gribouillis = [modele[0]];
  for (let k = 0; k < 20; k++) {
    gribouillis.push({ x: k % 2 ? 110 : -10, y: -110 + k * 6 });
  }
  gribouillis.push(modele.at(-1));
  assert.ok(!verifierTrait(espacer(gribouillis, 4), modele, 25).ok);
});

test("une lettre bien différente tracée à la place : refusée", () => {
  const paires = [["l", "e"], ["e", "l"], ["o", "a"], ["m", "n"], ["j", "i"], ["b", "o"]];
  for (const tolerance of TOLERANCES) {
    for (const [tracee, attendue] of paires) {
      const r = verifierTrait(
        modeleMot(tracee).traits[0].reperes,
        modeleMot(attendue).traits[0].reperes,
        tolerance,
      );
      assert.ok(!r.ok, `${tracee} accepté pour ${attendue} (tolérance ${tolerance})`);
    }
  }
});

test("tracé vide : refusé sans erreur", () => {
  assert.equal(verifierTrait([], modeleMot("i").traits[0].reperes, 25).ok, false);
});

test("couverture dans l'ordre : complète à l'endroit, faible à l'envers", () => {
  const modele = modeleMot("e").traits[0].reperes;
  assert.equal(couvertureOrdonnee(modele, modele, 20), 1);
  assert.ok(couvertureOrdonnee([...modele].reverse(), modele, 20) < 0.6);
});

// ---------- Choix du contact (stylet, paume, deuxième doigt) ----------

const REGLAGES = { contactLargePx: 60, immobilePx: 12 };

test("contact : la pointe est suivie, la paume ignorée", () => {
  assert.equal(choisirContact({ largeur: 20, hauteur: 18 }, null, REGLAGES), "suivre");
  assert.equal(choisirContact({ largeur: 90, hauteur: 70 }, null, REGLAGES), "ignorer");
  // Tablette qui ne mesure pas la taille du contact : on suit.
  assert.equal(choisirContact({ largeur: 0, hauteur: 0 }, null, REGLAGES), "suivre");
  assert.equal(choisirContact({}, null, REGLAGES), "suivre");
});

test("contact : un second contact est ignoré pendant un tracé", () => {
  assert.equal(choisirContact({ largeur: 20, hauteur: 20 }, { deplacement: 80 }, REGLAGES), "ignorer");
});

test("contact : paume posée d'abord (immobile), puis le stylet → on suit le stylet", () => {
  assert.equal(choisirContact({ largeur: 20, hauteur: 20 }, { deplacement: 3 }, REGLAGES), "remplacer");
});

// ---------- Questions de l'activité ----------

test("niveaux : lettres simples, toutes les lettres, puis des mots", () => {
  for (let k = 0; k < 200; k++) {
    const q1 = genererEcriture(1);
    assert.ok(LETTRES_NIVEAU_1.includes(q1.cle));
    assert.ok(LETTRES_NIVEAU_2.includes(genererEcriture(2).cle));
    const q3 = genererEcriture(3);
    assert.ok(MOTS_ECRITURE.includes(q3.cle));
    assert.equal(q3.modele.texte, q3.cle);
    assert.match(q3.consigne, /^Écris le mot /);
  }
  assert.throws(() => genererEcriture(4), /Niveau inconnu/);
});

test("consigne lue : le nom de la lettre (pas la lettre seule)", () => {
  const q = genererEcriture(2, () => 24 / 26); // y
  assert.equal(q.cle, "y");
  assert.match(q.aLire, /i grec/);
});

test("jamais deux fois la même lettre ou le même mot de suite", () => {
  for (const niveau of [1, 2, 3]) {
    const suivante = sansRepetition(() => genererEcriture(niveau));
    let precedente = suivante().cle;
    for (let k = 0; k < 100; k++) {
      const cle = suivante().cle;
      assert.notEqual(cle, precedente);
      precedente = cle;
    }
  }
});

// ---------- Cadrage à l'écran ----------

test("cadrage : tout le modèle est visible, lettre courte cadrée plus serré", () => {
  for (const texte of TOUS_LES_TEXTES) {
    const modele = modeleMot(texte);
    const c = cadrage(modele);
    for (const p of modele.traits.flatMap((t) => t.reperes)) {
      assert.ok(p.x > c.x && p.x < c.x + c.largeur && p.y > c.y && p.y < c.y + c.hauteur, texte);
    }
  }
  assert.ok(cadrage(modeleMot("e")).hauteur < cadrage(modeleMot("l")).hauteur);
});

test("échelle limitée : une lettre seule n'est jamais géante", () => {
  const echelleMax = HAUTEUR_LETTRE_MAX_PX / 100;
  const c = limiterEchelle(cadrage(modeleMot("e")), 800, 600, echelleMax);
  assert.ok(Math.abs(Math.min(800 / c.largeur, 600 / c.hauteur) - echelleMax) < 1e-9);
  // Petite zone : le cadre ne change pas.
  const petit = cadrage(modeleMot("lune"));
  assert.deepEqual(limiterEchelle(petit, 300, 200, echelleMax), petit);
  // Zone pas encore affichée (taille 0) : le cadre ne change pas.
  assert.deepEqual(limiterEchelle(petit, 0, 0, echelleMax), petit);
});
