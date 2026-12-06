// Tests du jeu « Lis les mots » : données, jamais de répétition, tirage,
// mécaniques, déblocage des niveaux et récompenses.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NIVEAUX_LECTURE, MOTS_POUR_DEBLOQUER } from "../src/js/donnees/lecture-mots.js";
import {
  CLE_LECTURE,
  MECANIQUES,
  motsDuNiveau,
  memoireInitiale,
  chargerMemoire,
  sauvegarderMemoire,
  effacerMemoire,
  tirerMot,
  noterResultat,
  motsRestants,
  mecaniquesPossibles,
  choisirMecanique,
  ecrituresProches,
  syllabesMelangees,
  creerExercice,
  repondreExercice,
  reussiDuPremierCoup,
  completerMot,
} from "../src/js/moteur/lecture-mots.js";
import {
  etatInitial,
  enregistrerResultat,
  niveauDebloque,
  reussitesManquantes,
  SEUIL_DEBLOCAGE,
} from "../src/js/moteur/progression.js";
import { compterExercice, nouvelleSerie } from "../src/js/moteur/temps-jeu.js";
import { EXERCICES_PAR_SERIE, MINUTES_SERIE_PARFAITE } from "../src/js/moteur/reglages-jeu.js";
import { DELAI_BLOCAGE_MS } from "../src/js/moteur/question.js";

const NIVEAUX = [1, 2, 3];
const TOUS = NIVEAUX.flatMap((n) => motsDuNiveau(NIVEAUX_LECTURE, n));

function fauxStockage() {
  const donnees = new Map();
  return {
    getItem: (k) => (donnees.has(k) ? donnees.get(k) : null),
    setItem: (k, v) => donnees.set(k, String(v)),
    removeItem: (k) => donnees.delete(k),
  };
}

// Hasard prévisible (pour rejouer exactement le même tirage).
function hasardFixe(graine = 1) {
  let x = graine;
  return () => {
    x = (x * 16807) % 2147483647;
    return (x - 1) / 2147483646;
  };
}

// ---------- Données ----------

test("données : environ 80 mots par niveau, avec le bon nombre de syllabes", () => {
  for (const n of NIVEAUX) {
    const mots = motsDuNiveau(NIVEAUX_LECTURE, n);
    assert.ok(mots.length >= 75, `niveau ${n} : ${mots.length} mots`);
    for (const m of mots) {
      assert.equal(m.syllabes.length, n + 1, `${m.syllabes.join("-")} au niveau ${n}`);
      assert.ok(m.syllabes.every((s) => s.length > 0), m.mot);
      assert.match(m.mot, /^[a-zàâäçéèêëîïôöùûüœ]+$/, `caractère inattendu dans ${m.mot}`);
    }
  }
});

test("données : chaque mot n'apparaît qu'une fois, tous niveaux confondus", () => {
  const vus = new Set();
  for (const m of TOUS) {
    assert.ok(!vus.has(m.mot), `mot en double : ${m.mot}`);
    vus.add(m.mot);
  }
});

test("données : niveau 1 sans sons complexes", () => {
  const COMPLEXES = ["eau", "au", "ai", "ei", "oin", "tion", "sion", "ill", "gn", "ph", "ien", "ier", "eu", "œ", "qu", "gu", "ui", "x", "ç"];
  for (const m of motsDuNiveau(NIVEAUX_LECTURE, 1)) {
    for (const son of COMPLEXES) assert.ok(!m.mot.includes(son), `${m.mot} contient « ${son} »`);
  }
});

test("données : au moins 3 images différentes par niveau, jamais deux fois la même dans un niveau", () => {
  for (const n of NIVEAUX) {
    const images = motsDuNiveau(NIVEAUX_LECTURE, n).filter((m) => m.image).map((m) => m.image);
    assert.ok(images.length >= 3, `niveau ${n}`);
    assert.equal(new Set(images).size, images.length, `image en double au niveau ${n}`);
  }
});

test("données : le seuil de déblocage est réglable et vaut 10 par défaut", () => {
  assert.equal(MOTS_POUR_DEBLOQUER, 10);
});

// ---------- Jamais de répétition ----------

test("jamais deux fois le même mot avant d'avoir vu tous les mots du niveau", () => {
  for (const n of NIVEAUX) {
    const mots = motsDuNiveau(NIVEAUX_LECTURE, n);
    let memoire = memoireInitiale();
    const vus = new Set();
    for (let i = 0; i < mots.length; i++) {
      const tirage = tirerMot(memoire, n, mots, hasardFixe(i + 7));
      memoire = tirage.memoire;
      assert.ok(!vus.has(tirage.mot.mot), `niveau ${n} : ${tirage.mot.mot} revu au tirage ${i}`);
      assert.equal(tirage.nouveauTour, false);
      vus.add(tirage.mot.mot);
    }
    assert.equal(vus.size, mots.length);
    assert.equal(motsRestants(memoire, n, mots), 0);
  }
});

test("la mémoire des mots vus survit à la fermeture de l'appli", () => {
  const stockage = fauxStockage();
  const mots = motsDuNiveau(NIVEAUX_LECTURE, 1);
  const vus = new Set();
  // 40 parties d'un seul mot : on recharge la mémoire à chaque fois, comme une réouverture.
  for (let i = 0; i < 40; i++) {
    const tirage = tirerMot(chargerMemoire(stockage), 1, mots);
    sauvegarderMemoire(stockage, tirage.memoire);
    assert.ok(!vus.has(tirage.mot.mot), `${tirage.mot.mot} revu après réouverture`);
    vus.add(tirage.mot.mot);
  }
});

test("les niveaux ont chacun leur mémoire", () => {
  let memoire = memoireInitiale();
  const mots1 = motsDuNiveau(NIVEAUX_LECTURE, 1);
  const mots2 = motsDuNiveau(NIVEAUX_LECTURE, 2);
  memoire = tirerMot(memoire, 1, mots1).memoire;
  assert.equal(motsRestants(memoire, 1, mots1), mots1.length - 1);
  assert.equal(motsRestants(memoire, 2, mots2), mots2.length);
});

test("tout vu : bravo (nouveau tour), mots ratés en priorité, puis le reste", () => {
  const mots = motsDuNiveau(NIVEAUX_LECTURE, 1).slice(0, 10);
  let memoire = memoireInitiale();
  const rates = new Set();
  for (let i = 0; i < mots.length; i++) {
    const tirage = tirerMot(memoire, 1, mots);
    memoire = tirage.memoire;
    const rate = i % 3 === 0; // un mot sur trois est raté
    if (rate) rates.add(tirage.mot.mot);
    memoire = noterResultat(memoire, 1, tirage.mot.mot, !rate);
  }
  const ordre = [];
  for (let i = 0; i < mots.length; i++) {
    const tirage = tirerMot(memoire, 1, mots);
    assert.equal(tirage.nouveauTour, i === 0, `nouveau tour annoncé au tirage ${i}`);
    memoire = tirage.memoire;
    ordre.push(tirage.mot.mot);
  }
  // Les ratés passent d'abord (le dernier mot du tour d'avant peut glisser d'une place).
  const premiers = ordre.slice(0, rates.size + 1);
  for (const r of rates) assert.ok(premiers.includes(r), `${r} (raté) pas en priorité : ${ordre}`);
  assert.equal(new Set(ordre).size, mots.length, "le nouveau tour ne répète pas de mot");
});

test("le nouveau tour ne commence jamais par le dernier mot du tour précédent", () => {
  const mots = motsDuNiveau(NIVEAUX_LECTURE, 1).slice(0, 4);
  for (let graine = 1; graine < 60; graine++) {
    const hasard = hasardFixe(graine);
    let memoire = memoireInitiale();
    let dernier = null;
    for (let i = 0; i < 4; i++) {
      const t = tirerMot(memoire, 1, mots, hasard);
      memoire = t.memoire;
      dernier = t.mot.mot;
    }
    // Le dernier mot est raté : il serait prioritaire, mais pas juste après lui-même.
    memoire = noterResultat(memoire, 1, dernier, false);
    const t = tirerMot(memoire, 1, mots, hasard);
    assert.notEqual(t.mot.mot, dernier);
  }
});

test("mot réussi du premier coup : il quitte les mots à revoir", () => {
  let memoire = noterResultat(memoireInitiale(), 1, "lune", false);
  assert.deepEqual(memoire.niveaux[1].rates, ["lune"]);
  memoire = noterResultat(memoire, 1, "lune", false);
  assert.deepEqual(memoire.niveaux[1].rates, ["lune"], "jamais en double");
  memoire = noterResultat(memoire, 1, "lune", true);
  assert.deepEqual(memoire.niveaux[1].rates, []);
});

test("mémoire abîmée ou mot retiré du fichier : pas de plantage", () => {
  const stockage = fauxStockage();
  stockage.setItem(CLE_LECTURE, "{pas du json");
  assert.deepEqual(chargerMemoire(stockage), memoireInitiale());
  stockage.setItem(CLE_LECTURE, JSON.stringify({ version: 1, niveaux: { 1: { vus: ["motdisparu"], rates: "x" } } }));
  const mots = motsDuNiveau(NIVEAUX_LECTURE, 1);
  const tirage = tirerMot(chargerMemoire(stockage), 1, mots);
  assert.equal(motsRestants(tirage.memoire, 1, mots), mots.length - 1);
  assert.deepEqual(effacerMemoire(stockage), memoireInitiale());
  assert.equal(stockage.getItem(CLE_LECTURE), null);
});

// ---------- Mécaniques ----------

test("mécaniques : « image » seulement pour les mots qui ont un émoji", () => {
  const avec = { mot: "lune", syllabes: ["lu", "ne"], image: "🌙" };
  const sans = { mot: "table", syllabes: ["ta", "ble"], image: "" };
  assert.deepEqual(mecaniquesPossibles(avec), MECANIQUES);
  assert.deepEqual(mecaniquesPossibles(sans), ["reconstituer", "ecouter"]);
  for (let i = 0; i < 200; i++) assert.notEqual(choisirMecanique(sans), "image");
});

test("mécaniques : jamais deux fois de suite la même, et les trois sortent", () => {
  const mot = { mot: "lune", syllabes: ["lu", "ne"], image: "🌙" };
  let precedente = null;
  const compte = { reconstituer: 0, image: 0, ecouter: 0 };
  for (let i = 0; i < 300; i++) {
    const m = choisirMecanique(mot, precedente);
    assert.notEqual(m, precedente);
    compte[m]++;
    precedente = m;
  }
  for (const m of MECANIQUES) assert.ok(compte[m] > 50, `${m} : ${compte[m]}`);
});

test("syllabes mélangées : jamais dans le bon ordre", () => {
  for (const m of TOUS) {
    for (let i = 0; i < 5; i++) {
      const pieces = syllabesMelangees(m.syllabes);
      assert.notDeepEqual(pieces.map((p) => p.texte), m.syllabes, m.mot);
      assert.deepEqual(pieces.map((p) => p.texte).sort(), [...m.syllabes].sort());
    }
  }
});

test("reconstituer : les syllabes dans l'ordre donnent une étoile", () => {
  const mot = TOUS.find((m) => m.mot === "chocolat");
  const ex = creerExercice(mot, "reconstituer", TOUS);
  const ids = mot.syllabes.map((s) => ex.pieces.find((p) => p.texte === s).id);
  assert.deepEqual(repondreExercice(ex, ids[0], 0), { type: "syllabe", etoiles: 0 });
  assert.deepEqual(repondreExercice(ex, ids[0], 0).type, "ignore", "syllabe déjà posée");
  assert.deepEqual(repondreExercice(ex, ids[1], 0), { type: "syllabe", etoiles: 0 });
  assert.deepEqual(repondreExercice(ex, ids[2], 0), { type: "bonne", etoiles: 1 });
  assert.ok(reussiDuPremierCoup(ex));
  assert.equal(repondreExercice(ex, ids[2], 0).type, "ignore", "mot fini");
});

test("reconstituer : une erreur ne retire pas d'étoile, bloque 1 s, la 2e montre le mot", () => {
  const mot = TOUS.find((m) => m.mot === "tomate");
  const ex = creerExercice(mot, "reconstituer", TOUS);
  const id = (s) => ex.pieces.find((p) => p.texte === s).id;
  assert.deepEqual(repondreExercice(ex, id("te"), 0), { type: "mauvaise", etoiles: 0 });
  assert.equal(repondreExercice(ex, id("to"), 10).type, "ignore", "bloqué juste après l'erreur");
  assert.equal(repondreExercice(ex, id("to"), DELAI_BLOCAGE_MS).type, "syllabe");
  // La syllabe touchée par erreur reste utilisable plus tard.
  assert.deepEqual(repondreExercice(ex, id("te"), 2 * DELAI_BLOCAGE_MS), { type: "revelee", etoiles: 0 });
  assert.equal(reussiDuPremierCoup(ex), false);
  completerMot(ex);
  assert.deepEqual(ex.posees.map((i) => ex.pieces.find((p) => p.id === i).texte), mot.syllabes);
});

test("choisir l'image : 3 images différentes, dont la bonne", () => {
  for (const n of NIVEAUX) {
    const mots = motsDuNiveau(NIVEAUX_LECTURE, n);
    for (const mot of mots.filter((m) => m.image)) {
      const ex = creerExercice(mot, "image", mots);
      const choix = ex.question.choix;
      assert.equal(choix.length, 3, mot.mot);
      assert.equal(new Set(choix).size, 3);
      assert.ok(choix.includes(mot.image));
      assert.equal(ex.question.enonce, mot.mot, "le mot est écrit");
      assert.ok(!String(ex.aLire).includes(mot.mot), "la voix ne dit pas le mot à lire");
    }
  }
});

test("écouter : 3 écritures, la bonne, une écriture proche qui n'est pas un vrai mot, la voix dit le mot", () => {
  const vrais = new Set(TOUS.map((m) => m.mot));
  for (const n of NIVEAUX) {
    const mots = motsDuNiveau(NIVEAUX_LECTURE, n);
    for (const mot of mots) {
      assert.ok(ecrituresProches(mot, vrais).length > 0, `aucune écriture proche pour ${mot.mot}`);
      const ex = creerExercice(mot, "ecouter", mots, { tousLesMots: TOUS });
      assert.equal(ex.question.choix.length, 3, mot.mot);
      assert.ok(ex.question.choix.includes(mot.mot));
      assert.ok(ex.question.choix.includes(ex.proche));
      assert.ok(!vrais.has(ex.proche), `${ex.proche} est un vrai mot`);
      assert.equal(ex.aLire, mot.mot);
    }
  }
});

test("écriture proche : une seule petite différence avec le mot", () => {
  const mot = { mot: "lune", syllabes: ["lu", "ne"], image: "" };
  const proches = ecrituresProches(mot);
  assert.ok(proches.includes("ulne"), "deux lettres inversées dans une syllabe");
  assert.ok(proches.includes("lume"), "m/n");
  assert.ok(!proches.includes("lune"));
  assert.ok(!ecrituresProches(mot, new Set(["lume"])).includes("lume"), "jamais un vrai mot");
});

test("choisir l'image et écouter : une erreur ne retire jamais d'étoile", () => {
  const mots = motsDuNiveau(NIVEAUX_LECTURE, 1);
  const mot = mots.find((m) => m.mot === "lune");
  for (const mecanique of ["image", "ecouter"]) {
    const ex = creerExercice(mot, mecanique, mots, { tousLesMots: TOUS });
    const fausses = ex.question.choix.filter((c) => c !== ex.question.bonneReponse);
    assert.deepEqual(repondreExercice(ex, fausses[0], 0), { type: "mauvaise", etoiles: 0 });
    assert.deepEqual(repondreExercice(ex, fausses[1], DELAI_BLOCAGE_MS), { type: "revelee", etoiles: 0 });
    const ex2 = creerExercice(mot, mecanique, mots, { tousLesMots: TOUS });
    assert.deepEqual(repondreExercice(ex2, ex2.question.bonneReponse, 0), { type: "bonne", etoiles: 1 });
  }
});

// ---------- Déblocage des niveaux et récompenses ----------

test("déblocage : le niveau 2 s'ouvre après MOTS_POUR_DEBLOQUER mots réussis au niveau 1", () => {
  let etat = etatInitial();
  const seuil = MOTS_POUR_DEBLOQUER;
  assert.equal(niveauDebloque(etat, "lecture-mots", 2, seuil), false);
  for (let i = 0; i < seuil; i++) {
    // Une erreur au milieu ne retarde ni ne retire rien.
    etat = enregistrerResultat(etat, "lecture-mots", 1, { type: "mauvaise", etoiles: 0 }, 3, seuil).etat;
    const gain = enregistrerResultat(etat, "lecture-mots", 1, { type: "bonne", etoiles: 1 }, 3, seuil);
    etat = gain.etat;
    assert.equal(gain.niveauDebloque, i === seuil - 1 ? 2 : null);
  }
  assert.equal(etat.etoiles, seuil, "aucune étoile perdue sur les erreurs");
  assert.equal(niveauDebloque(etat, "lecture-mots", 2, seuil), true);
  assert.equal(niveauDebloque(etat, "lecture-mots", 3, seuil), false);
  assert.equal(reussitesManquantes(etat, "lecture-mots", 3, seuil), seuil);
});

test("déblocage : un autre seuil est respecté, les autres activités gardent le leur", () => {
  let etat = etatInitial();
  for (let i = 0; i < 4; i++) {
    etat = enregistrerResultat(etat, "lecture-mots", 1, { type: "bonne", etoiles: 1 }, 3, 4).etat;
  }
  assert.equal(niveauDebloque(etat, "lecture-mots", 2, 4), true);
  assert.equal(niveauDebloque(etat, "lecture-mots", 2), 4 >= SEUIL_DEBLOCAGE);
  // Un mot montré après 2 erreurs ne compte pas comme réussi.
  const apres = enregistrerResultat(etatInitial(), "lecture-mots", 1, { type: "revelee", etoiles: 0 }, 3, 1);
  assert.equal(apres.niveauDebloque, null);
});

test("récompenses : mêmes étoiles et stickers que les autres exercices", () => {
  let etat = etatInitial();
  let stickers = 0;
  for (let i = 0; i < 5; i++) {
    const gain = enregistrerResultat(etat, "lecture-mots", 1, { type: "bonne", etoiles: 1 }, 3, MOTS_POUR_DEBLOQUER);
    etat = gain.etat;
    if (gain.nouveauSticker) stickers++;
  }
  assert.equal(etat.etoiles, 5);
  assert.equal(stickers, 1, "un sticker toutes les 5 étoiles dans la 1re série");
});

test("temps de jeu : une série de mots compte comme une série d'exercices", () => {
  let serie = nouvelleSerie();
  let minutes = 0;
  for (let i = 0; i < EXERCICES_PAR_SERIE; i++) {
    // Les syllabes intermédiaires ne comptent pas comme un exercice.
    serie = compterExercice(serie, "syllabe").serie;
    const r = compterExercice(serie, "bonne");
    serie = r.serie;
    minutes += r.minutes;
  }
  assert.equal(minutes, MINUTES_SERIE_PARFAITE);
});

// ---------- Intégration ----------

test("intégration : tuile d'accueil, écran, cache hors connexion", () => {
  const app = readFileSync(new URL("../src/js/app.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../src/index.html", import.meta.url), "utf8");
  const sw = readFileSync(new URL("../src/sw.js", import.meta.url), "utf8");
  assert.match(app, /id: "lecture-mots"/);
  assert.match(html, /id="ecran-lecture"/);
  assert.match(sw, /"\.\/js\/moteur\/lecture-mots\.js"/);
  assert.match(sw, /"\.\/js\/donnees\/lecture-mots\.js"/);
  // Les exercices existants sont toujours là.
  for (const id of ["lettres", "chiffres", "mots", "phrases", "dictee", "memory"]) {
    assert.match(app, new RegExp(`id: "${id}"`));
  }
});
