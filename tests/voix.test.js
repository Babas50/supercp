// Tests du choix de la voix (sans navigateur : on fabrique de fausses voix).
import { test } from "node:test";
import assert from "node:assert/strict";
import { choisirVoix, noterVoix, vitesse } from "../src/js/voix.js";

const VOIX = [
  { name: "Français", lang: "fr-FR", localService: true },
  { name: "English United States", lang: "en-US", localService: true },
  { name: "English United Kingdom", lang: "en-GB", localService: true },
  { name: "Google UK English Female", lang: "en-GB", localService: false },
  { name: "Deutsch", lang: "de-DE", localService: true },
];

test("préfère une voix anglaise de qualité supérieure", () => {
  assert.equal(choisirVoix(VOIX, "en-GB").name, "Google UK English Female");
});

test("sans voix de qualité, préfère l'anglais britannique, puis américain", () => {
  const simples = VOIX.filter((v) => !v.name.startsWith("Google"));
  assert.equal(choisirVoix(simples, "en-GB").name, "English United Kingdom");
  const sansGB = simples.filter((v) => v.lang !== "en-GB");
  assert.equal(choisirVoix(sansGB, "en-GB").name, "English United States");
});

test("ne choisit jamais une voix d'une autre langue", () => {
  assert.equal(noterVoix(VOIX[4], "en-GB"), -1);
  assert.equal(choisirVoix([VOIX[0], VOIX[4]], "en-GB"), null);
  assert.equal(choisirVoix(VOIX, "fr-FR").name, "Français");
});

test("accepte les codes de langue écrits avec _ (certains Android)", () => {
  assert.ok(noterVoix({ name: "x", lang: "en_GB" }, "en-GB") > 0);
});

test("aucune voix disponible : null, sans planter", () => {
  assert.equal(choisirVoix([], "en-GB"), null);
});

test("débit plus lent en anglais, et encore plus lent pour réécouter", () => {
  assert.ok(vitesse("en-GB") < vitesse("fr-FR"));
  assert.ok(vitesse("en-GB", true) < vitesse("en-GB"));
  assert.ok(vitesse("fr-FR", true) > 0.5);
});

// ---------- Lecture en plusieurs morceaux (fausse synthèse vocale) ----------

import { lire, arreterLecture, morceauxALire, PAUSE_MS } from "../src/js/voix.js";

/**
 * Installe une fausse synthèse vocale. mode :
 * - "normal" : signale la fin de chaque morceau
 * - "muet"   : ne signale jamais la fin (bug de certains navigateurs)
 * - "panne"  : speak() lève une erreur
 */
function fausseVoix(mode = "normal") {
  const lus = [];
  globalThis.SpeechSynthesisUtterance = class {
    constructor(texte) {
      this.text = texte;
    }
  };
  globalThis.window = {
    speechSynthesis: {
      cancel() {},
      getVoices: () => [],
      speak(phrase) {
        if (mode === "panne") throw new Error("voix en panne");
        lus.push(phrase.text);
        if (mode === "normal") setTimeout(() => phrase.onend?.(), 5);
      },
    },
  };
  return lus;
}

test("morceauxALire : accepte un texte ou une liste, retire les vides", () => {
  assert.deepEqual(morceauxALire("Bonjour"), ["Bonjour"]);
  assert.deepEqual(morceauxALire(["Bravo !", null, " ", "Le chat dort."]), ["Bravo !", "Le chat dort."]);
});

test("lit les morceaux dans l'ordre, avec un silence entre eux", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const lus = fausseVoix();
  const fini = lire(["Le", "dort.", "Quel mot manque ?"]);
  assert.deepEqual(lus, ["Le"]);
  t.mock.timers.tick(5); // fin du 1er morceau
  t.mock.timers.tick(PAUSE_MS - 1);
  assert.deepEqual(lus, ["Le"], "le silence n'est pas encore fini");
  t.mock.timers.tick(1);
  assert.deepEqual(lus, ["Le", "dort."]);
  t.mock.timers.tick(5); // fin du 2e morceau
  t.mock.timers.tick(PAUSE_MS);
  assert.deepEqual(lus, ["Le", "dort.", "Quel mot manque ?"]);
  t.mock.timers.tick(5); // fin du dernier morceau : la promesse est tenue
  await fini;
});

test("une voix qui ne signale jamais la fin ne bloque pas la lecture", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const lus = fausseVoix("muet");
  const fini = lire(["Bravo !", "Le chat dort."]);
  for (let i = 0; i < 4; i++) t.mock.timers.tick(60_000); // délai de secours, silence, délai de secours
  assert.deepEqual(lus, ["Bravo !", "Le chat dort."]);
  await fini;
});

test("une voix en panne : la lecture se termine sans erreur", async () => {
  fausseVoix("panne");
  await lire(["Le", "dort."]);
});

test("sans synthèse vocale : la lecture se termine tout de suite", async () => {
  globalThis.window = {};
  await lire("Bonjour");
  arreterLecture();
});

test("arrêter la lecture empêche la suite d'être lue", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const lus = fausseVoix();
  const fini = lire(["Le", "dort."]);
  arreterLecture();
  t.mock.timers.tick(5);
  t.mock.timers.tick(PAUSE_MS);
  assert.deepEqual(lus, ["Le"]);
  await fini;
});
