// tests/e2e/bible-icones.spec.ts
// Lot I1 : boutons de la bible en icones SVG, sans symbole dans le texte
// (creation de fiche, Relation, Inverser, Nouvel evenement).

import { expect, test, type Locator } from "@playwright/test";
import { launchApp } from "./app";
import { openProject } from "./projet";

const PROJECT = "Essai icones bible";
const CH1 = "Chapitre 1";
const STAMP = "2024-01-01T00:00:00.000Z";
const E = String.fromCharCode(233);
const SYMBOLS = [8599, 8592, 8645, 8635, 43].map((code) => String.fromCharCode(code));

function sheet(id: string, name: string): Record<string, unknown> {
  return {
    id: id,
    name: name,
    wbType: "character",
    content: {},
    folderId: null,
    tags: [],
    aliases: [],
    createdAt: STAMP,
    updatedAt: STAMP
  };
}

// Reglages initiaux : un roman, deux fiches (la relation demande deux fiches).
function iconConfig(): Record<string, unknown> {
  return {
    language: "fr",
    theme: "dark",
    currentProject: null,
    nativeSpellcheckEnabled: false,
    projects: {
      [PROJECT]: {
        projectType: "novel",
        wbFormat: 2,
        chapters: { [CH1]: "<p>Bonjour.</p>" },
        world: {
          item_e2e_a: sheet("item_e2e_a", "Alice"),
          item_e2e_b: sheet("item_e2e_b", "Bob")
        },
        wbFolders: [],
        wbRelationTypes: [],
        wbRelations: [],
        wbTimeline: [],
        writingSessions: [],
        goals: []
      }
    },
    uiState: {
      [PROJECT]: {
        openTabs: [{ name: CH1, type: "chapter" }],
        activeTab: CH1,
        activeType: "chapter"
      }
    }
  };
}

// Le bouton contient une icone SVG, et son texte visible ne contient aucun symbole.
async function expectIconButton(button: Locator, label: string, what: string): Promise<void> {
  await expect(button, what).toBeVisible({ timeout: 15000 });
  await expect(button.locator("svg.ui-icon"), what + " : icone").toHaveCount(1);
  const text = ((await button.textContent()) || "").trim();
  expect(text, what + " : texte").toBe(label);
  for (const symbol of SYMBOLS) {
    expect(text.includes(symbol), what + " : symbole " + symbol.charCodeAt(0)).toBe(false);
  }
}

test("Bible : boutons en icones, sans symbole dans le texte", async () => {
  test.setTimeout(120000);
  const launched = await launchApp(iconConfig());
  try {
    const page = launched.page;
    await openProject(page, PROJECT);

    // 1. Bouton de creation de fiche : icone plus, sans texte.
    await expectIconButton(page.locator("#btnNewWB"), "", "creation de fiche");

    // 2. Atelier, onglet Relations : bouton Relation.
    await page.locator("#btnWbWorkspace").click();
    await page.locator("#wb-ws-tab-relations").click();
    const add = page.locator("#wb-ws-pane-relations .wb-rel-add").first();
    await expectIconButton(add, "Relation", "bouton Relation");

    // 3. Fenetre Nouvelle relation : bouton Inverser, puis Annuler.
    await add.click();
    const relModal = page.locator(".modal").filter({ has: page.locator(".wb-rel-form") });
    const swap = relModal.locator(".wb-rel-swap");
    await expectIconButton(swap, "Inverser", "bouton Inverser");
    await relModal.getByRole("button", { name: "Annuler", exact: true }).click();
    await expect(swap).toBeHidden({ timeout: 10000 });

    // 4. Onglet Frise : bouton Nouvel evenement.
    await page.locator("#wb-ws-tab-timeline").click();
    const create = page.locator("#wb-ws-pane-timeline .wb-tl-btn-primary").first();
    await expectIconButton(create, "Nouvel " + E + "v" + E + "nement", "bouton Nouvel evenement");
  } finally {
    await launched.close();
  }
});
