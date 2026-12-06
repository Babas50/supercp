// Tests de la progression : sauvegarde, niveaux, stickers.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  etatInitial,
  charger,
  sauvegarder,
  niveauDebloque,
  reussitesManquantes,
  etatStickers,
  etoilesAvantSticker,
  etoilesParSticker,
  medailles,
  etoilesDuPalier,
  enregistrerColoriage,
  enregistrerResultat,
  CLE_STOCKAGE,
  SEUIL_DEBLOCAGE,
  ETOILES_PAR_STICKER,
  ETOILES_PAR_MEDAILLE,
  STICKERS_PAR_SERIE,
  reinitialiser,
  questionParent,
  reponseParentJuste,
  impressionReserveeAdulte,
} from "../src/js/moteur/progression.js";

// Faux localStorage : un simple dictionnaire en mémoire.
function fauxStockage(depart = {}) {
  const donnees = { ...depart };
  return {
    getItem: (cle) => (cle in donnees ? donnees[cle] : null),
    setItem: (cle, valeur) => {
      donnees[cle] = String(valeur);
    },
    donnees,
  };
}

const BONNE = { type: "bonne", etoiles: 1 };
const MAUVAISE = { type: "mauvaise", etoiles: -1 };

// Applique plusieurs résultats à la suite.
function jouer(etat, matiere, niveau, resultats) {
  for (const r of resultats) etat = enregistrerResultat(etat, matiere, niveau, r).etat;
  return etat;
}

test("sauvegarder puis charger redonne la même progression", () => {
  const stockage = fauxStockage();
  const etat = jouer(etatInitial(), "additions", 1, [BONNE, BONNE, MAUVAISE]);
  sauvegarder(stockage, etat);
  assert.deepEqual(charger(stockage), etat);
});

test("charger sans données : progression neuve", () => {
  assert.deepEqual(charger(fauxStockage()), etatInitial());
});

test("charger des données abîmées : progression neuve, sans planter", () => {
  assert.deepEqual(charger(fauxStockage({ [CLE_STOCKAGE]: "{pas du json" })), etatInitial());
  assert.deepEqual(charger(fauxStockage({ [CLE_STOCKAGE]: '{"version":99}' })), etatInitial());
});

test("sauvegarder ne plante pas si le stockage est interdit", () => {
  const stockage = { setItem: () => { throw new Error("plein"); } };
  assert.doesNotThrow(() => sauvegarder(stockage, etatInitial()));
});

test("le niveau 1 est ouvert, les niveaux 2 et 3 sont fermés au départ", () => {
  const etat = etatInitial();
  assert.equal(niveauDebloque(etat, "additions", 1), true);
  assert.equal(niveauDebloque(etat, "additions", 2), false);
  assert.equal(niveauDebloque(etat, "additions", 3), false);
  assert.equal(reussitesManquantes(etat, "additions", 2), SEUIL_DEBLOCAGE);
});

test("le niveau 2 s'ouvre après 10 bonnes réponses au niveau 1, et le signale une seule fois", () => {
  let etat = jouer(etatInitial(), "additions", 1, Array(SEUIL_DEBLOCAGE - 1).fill(BONNE));
  assert.equal(niveauDebloque(etat, "additions", 2), false);
  const r = enregistrerResultat(etat, "additions", 1, BONNE);
  assert.equal(r.niveauDebloque, 2);
  assert.equal(niveauDebloque(r.etat, "additions", 2), true);
  // La bonne réponse suivante ne ré-annonce pas le niveau 2.
  assert.equal(enregistrerResultat(r.etat, "additions", 1, BONNE).niveauDebloque, null);
});

test("les erreurs ne font pas perdre un niveau débloqué", () => {
  let etat = jouer(etatInitial(), "additions", 1, Array(SEUIL_DEBLOCAGE).fill(BONNE));
  etat = jouer(etat, "additions", 1, Array(20).fill(MAUVAISE));
  assert.equal(niveauDebloque(etat, "additions", 2), true);
});

test("chaque matière a ses propres niveaux", () => {
  const etat = jouer(etatInitial(), "additions", 1, Array(SEUIL_DEBLOCAGE).fill(BONNE));
  assert.equal(niveauDebloque(etat, "additions", 2), true);
  assert.equal(niveauDebloque(etat, "soustractions", 2), false);
});

test("réussir le dernier niveau n'annonce pas de niveau 4", () => {
  const etat = jouer(etatInitial(), "additions", 3, Array(SEUIL_DEBLOCAGE - 1).fill(BONNE));
  assert.equal(enregistrerResultat(etat, "additions", 3, BONNE).niveauDebloque, null);
});

test("un sticker est gagné toutes les 5 étoiles", () => {
  let etat = jouer(etatInitial(), "additions", 1, Array(ETOILES_PAR_STICKER - 1).fill(BONNE));
  assert.equal(etatStickers(etat).total, 0);
  const r = enregistrerResultat(etat, "additions", 1, BONNE);
  assert.deepEqual(r.nouveauSticker, { serie: 0, rang: 0 });
  assert.equal(etatStickers(r.etat).total, 1);
});

test("un sticker gagné n'est jamais perdu, ni gagné deux fois", () => {
  // 5 étoiles (1 sticker), puis 3 erreurs (2 étoiles), puis 3 bonnes (5 étoiles).
  let etat = jouer(etatInitial(), "additions", 1, Array(5).fill(BONNE));
  etat = jouer(etat, "additions", 1, [MAUVAISE, MAUVAISE, MAUVAISE]);
  assert.equal(etatStickers(etat).total, 1);
  let nouveaux = 0;
  for (let k = 0; k < 3; k++) {
    const r = enregistrerResultat(etat, "additions", 1, BONNE);
    if (r.nouveauSticker) nouveaux++;
    etat = r.etat;
  }
  assert.equal(nouveaux, 0);
  assert.equal(etatStickers(etat).total, 1);
});

// Fait gagner des étoiles une par une jusqu'à "cible" (record compris).
function monterJusqua(etat, cible) {
  const gains = [];
  while (etat.etoiles < cible) {
    const r = enregistrerResultat(etat, "additions", 1, BONNE);
    gains.push(r);
    etat = r.etat;
  }
  return { etat, gains };
}

test("une série de stickers complète fait gagner un dessin, puis une nouvelle série commence", () => {
  const prixSerie0 = STICKERS_PAR_SERIE * etoilesParSticker(0);
  const { etat, gains } = monterJusqua(etatInitial(), prixSerie0);
  const dessins = gains.filter((g) => g.nouveauDessin !== null);
  assert.equal(dessins.length, 1);
  assert.equal(dessins[0].nouveauDessin, 0);
  // Le dessin arrive avec le dernier sticker de la série.
  assert.deepEqual(dessins[0].nouveauSticker, { serie: 0, rang: STICKERS_PAR_SERIE - 1 });
  assert.deepEqual(
    { ...etatStickers(etat), seuilSuivant: undefined },
    { total: STICKERS_PAR_SERIE, serie: 1, dansSerie: 0, seuilSuivant: undefined },
  );
});

test("les séries suivantes demandent un peu plus d'étoiles par sticker, avec un maximum", () => {
  assert.equal(etoilesParSticker(0), ETOILES_PAR_STICKER);
  for (let serie = 1; serie < 50; serie++) {
    assert.ok(etoilesParSticker(serie) >= etoilesParSticker(serie - 1));
    assert.ok(etoilesParSticker(serie) <= 15);
  }
  assert.ok(etoilesParSticker(1) > etoilesParSticker(0));
  // 2e série : le 1er sticker coûte plus cher que dans la 1re série.
  const debut = STICKERS_PAR_SERIE * etoilesParSticker(0);
  const etat = { ...etatInitial(), etoiles: debut, etoilesRecord: debut };
  assert.equal(etoilesAvantSticker(etat), etoilesParSticker(1));
});

test("les séries continuent sans fin (on peut toujours gagner des stickers)", () => {
  const etat = { ...etatInitial(), etoiles: 10_000, etoilesRecord: 10_000 };
  const s = etatStickers(etat);
  assert.ok(s.serie > 20);
  assert.ok(s.dansSerie < STICKERS_PAR_SERIE);
  assert.equal(s.total, s.serie * STICKERS_PAR_SERIE + s.dansSerie);
  assert.ok(etoilesAvantSticker(etat) > 0);
});

test("prochain sticker : compte depuis les étoiles actuelles, même après des erreurs", () => {
  let etat = jouer(etatInitial(), "additions", 1, Array(7).fill(BONNE)); // 1 sticker, 7 étoiles
  assert.equal(etoilesAvantSticker(etat), 3);
  etat = jouer(etat, "additions", 1, [MAUVAISE, MAUVAISE]); // 5 étoiles
  assert.equal(etoilesAvantSticker(etat), 5);
});

test("à 100 étoiles : une médaille, le compteur repart de zéro", () => {
  const { etat, gains } = monterJusqua(etatInitial(), ETOILES_PAR_MEDAILLE);
  const annonces = gains.filter((g) => g.nouvelleMedaille !== null);
  assert.equal(annonces.length, 1);
  assert.equal(annonces[0].nouvelleMedaille, 1);
  assert.equal(medailles(etat), 1);
  assert.equal(etoilesDuPalier(etat), 0);
  const plus = jouer(etat, "additions", 1, Array(37).fill(BONNE));
  assert.equal(medailles(plus), 1);
  assert.equal(etoilesDuPalier(plus), 37);
  assert.equal(plus.etoiles, 137); // le total cumulé est conservé
});

test("une médaille n'est jamais perdue : les étoiles ne descendent pas sous le palier", () => {
  let { etat } = monterJusqua(etatInitial(), 203);
  etat = jouer(etat, "additions", 1, Array(10).fill(MAUVAISE));
  assert.equal(etat.etoiles, 200);
  assert.equal(medailles(etat), 2);
  assert.equal(etoilesDuPalier(etat), 0);
  // Remonter à 300 donne bien une 3e médaille, annoncée une seule fois.
  const { gains } = monterJusqua(etat, 300);
  assert.equal(gains.filter((g) => g.nouvelleMedaille !== null).length, 1);
});

test("ancienne sauvegarde : étoiles remontées au palier, coloriages ajoutés", () => {
  const ancienne = { version: 1, etoiles: 95, etoilesRecord: 130, reussites: {} };
  const etat = charger(fauxStockage({ [CLE_STOCKAGE]: JSON.stringify(ancienne) }));
  assert.equal(etat.etoiles, 100);
  assert.equal(medailles(etat), 1);
  assert.deepEqual(etat.coloriages, {});
  // 130 étoiles au record : la 1re série (40) et la 2e (56) sont finies.
  assert.equal(etatStickers(etat).serie, 2);
});

test("les couleurs d'un dessin sont enregistrées sans toucher l'ancien état", () => {
  const avant = etatInitial();
  const apres = enregistrerColoriage(avant, 0, ["#e74c3c", null]);
  assert.deepEqual(apres.coloriages, { 0: ["#e74c3c", null] });
  assert.deepEqual(avant.coloriages, {});
});

test("enregistrerResultat ne modifie pas l'ancien état", () => {
  const avant = etatInitial();
  const copie = structuredClone(avant);
  enregistrerResultat(avant, "additions", 1, BONNE);
  assert.deepEqual(avant, copie);
});

test("reinitialiser efface la progression enregistrée", () => {
  const stockage = { ...fauxStockage(), removeItem(cle) { delete this.donnees[cle]; } };
  const etat = jouer(etatInitial(), "additions", 1, Array(12).fill(BONNE));
  sauvegarder(stockage, etat);
  const neuf = reinitialiser(stockage);
  assert.deepEqual(neuf, etatInitial());
  assert.deepEqual(charger(stockage), etatInitial());
  assert.equal(etatStickers(neuf).total, 0);
  assert.equal(niveauDebloque(neuf, "additions", 2), false);
});

test("reinitialiser ne plante pas si le stockage est interdit", () => {
  const stockage = { removeItem: () => { throw new Error("interdit"); } };
  assert.deepEqual(reinitialiser(stockage), etatInitial());
});

test("question parent : multiplication des tables de 6 à 9", () => {
  for (let k = 0; k < 200; k++) {
    const q = questionParent();
    const [a, b] = q.texte.split(" × ").map(Number);
    assert.ok(a >= 6 && a <= 9 && b >= 6 && b <= 9);
    assert.equal(q.reponse, a * b);
  }
});

test("réponse parent : juste, fausse, espaces tolérés", () => {
  const q = { texte: "7 × 8", reponse: 56 };
  assert.ok(reponseParentJuste(q, "56"));
  assert.ok(reponseParentJuste(q, " 56 "));
  assert.ok(!reponseParentJuste(q, "54"));
  assert.ok(!reponseParentJuste(q, ""));
});

test("impression : le dessin vierge reste libre, même si le coloriage est commencé", () => {
  assert.ok(!impressionReserveeAdulte(["#e74c3c", null], false));
  assert.ok(!impressionReserveeAdulte(undefined, false));
});

test("impression : un dessin colorié sur l'appareil demande un adulte", () => {
  assert.ok(impressionReserveeAdulte(["#e74c3c", null, null]));
  assert.ok(impressionReserveeAdulte([null, null, "#3498db"], true));
});

test("impression : un coloriage encore vide (ou effacé) s'imprime librement", () => {
  assert.ok(!impressionReserveeAdulte(undefined));
  assert.ok(!impressionReserveeAdulte([]));
  assert.ok(!impressionReserveeAdulte([null, null, null]));
});

test("progression d'une activité retirée (ancienne Écriture) : chargée sans erreur, étoiles et stickers gardés", () => {
  const ancienne = {
    ...etatInitial(),
    etoiles: 137,
    etoilesRecord: 140,
    reussites: { ecriture: { 1: 12, 2: 4 }, additions: { 1: 11 } },
  };
  const etat = charger(fauxStockage({ [CLE_STOCKAGE]: JSON.stringify(ancienne) }));
  assert.equal(etat.etoiles, 137);
  assert.equal(medailles(etat), 1);
  assert.deepEqual(etatStickers(etat), etatStickers(ancienne));
  assert.equal(niveauDebloque(etat, "additions", 2), true);
  // On continue à jouer normalement et la sauvegarde marche.
  const stockage = fauxStockage();
  sauvegarder(stockage, jouer(etat, "lettres", 1, [BONNE]));
  assert.equal(charger(stockage).etoiles, 138);
});
