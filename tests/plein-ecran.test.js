// Tests du plein écran (avec une fausse page : pas de navigateur).
import { test } from "node:test";
import assert from "node:assert/strict";
import { entrerPleinEcran, sortirPleinEcran, elementPleinEcran } from "../src/js/plein-ecran.js";

function faussePage({ avecApi = true, refus = false } = {}) {
  const page = { fullscreenElement: null, appels: [] };
  page.documentElement = {};
  if (avecApi) {
    page.documentElement.requestFullscreen = function (options) {
      page.appels.push(["entrer", options]);
      if (refus) return Promise.reject(new Error("pas de geste"));
      page.fullscreenElement = this;
      return Promise.resolve();
    };
    page.exitFullscreen = () => {
      page.appels.push(["sortir"]);
      page.fullscreenElement = null;
      return Promise.resolve();
    };
  }
  return page;
}

test("entre en plein écran en cachant la barre de navigation, puis en sort", () => {
  const page = faussePage();
  entrerPleinEcran(page);
  assert.equal(elementPleinEcran(page), page.documentElement);
  assert.deepEqual(page.appels, [["entrer", { navigationUI: "hide" }]]);
  sortirPleinEcran(page);
  assert.equal(elementPleinEcran(page), null);
});

test("ne redemande pas le plein écran s'il est déjà actif, ne sort pas s'il ne l'est pas", () => {
  const page = faussePage();
  sortirPleinEcran(page);
  entrerPleinEcran(page);
  entrerPleinEcran(page);
  assert.deepEqual(page.appels.map((a) => a[0]), ["entrer"]);
});

test("ne plante pas sans plein écran (iPhone) ni en cas de refus", async () => {
  assert.doesNotThrow(() => entrerPleinEcran(faussePage({ avecApi: false })));
  assert.doesNotThrow(() => sortirPleinEcran(faussePage({ avecApi: false })));
  entrerPleinEcran(faussePage({ refus: true }));
  await new Promise((r) => setTimeout(r, 0)); // aucun refus non intercepté
});

test("utilise l'ancien nom Safari (webkit) si besoin", () => {
  const page = { webkitFullscreenElement: null, documentElement: {} };
  page.documentElement.webkitRequestFullscreen = function () {
    page.webkitFullscreenElement = this;
  };
  page.webkitExitFullscreen = () => (page.webkitFullscreenElement = null);
  entrerPleinEcran(page);
  assert.equal(elementPleinEcran(page), page.documentElement);
  sortirPleinEcran(page);
  assert.equal(elementPleinEcran(page), null);
});
