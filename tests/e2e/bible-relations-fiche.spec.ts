// tests/e2e/bible-relations-fiche.spec.ts
// Lots W4 et I5 : section Relations de la fiche. Les relations sont lues dans
// les deux sens ; le bouton Ajouter une relation ouvre un petit cadre dont les
// menus ont une case de recherche (clavier compris) ; Echap ferme seulement la
// liste ; un doublon est refuse ; Ctrl+Z annule ; la croix retire ; un clic sur
// l autre fiche l affiche dans le panneau.

import { expect, test, type Page } from "@playwright/test";
import { launchApp, readConfig } from "./app";

const WHATS_NEW_KEY = "scriptorium.whatsNew.lastSeenVersion";
const PROJECT = "Essai relations fiche";
const CH1 = "Chapitre 1";
const ALICE = "item_e2e_alice";
const BOB = "item_e2e_bob";
const CARL = "item_e2e_carl";
const STAMP = "2024-01-01T00:00:00.000Z";
const SECTION = "#wbRelationsSection";
const PANEL = ".ui-ss-panel";

interface StoredRelation {
  sourceId?: unknown;
  targetId?: unknown;
  typeId?: unknown;
}

function character(id: string, name: string): Record<string, unknown> {
  return {
    id,
    name,
    wbType: "character",
    content: {},
    folderId: null,
    tags: [],
    aliases: [],
    createdAt: STAMP,
    updatedAt: STAMP
  };
}

// Roman d un chapitre, trois fiches, deux relations ; fiche d Alice ouverte.
function relationsConfig(): Record<string, unknown> {
  return {
    language: "fr",
    theme: "dark",
    currentProject: null,
    nativeSpellcheckEnabled: false,
    projects: {
      [PROJECT]: {
        projectType: "novel",
        wbFormat: 2,
        chapters: { [CH1]: "<p>Il etait une fois.</p>" },
        world: {
          [ALICE]: character(ALICE, "Alice"),
          [BOB]: character(BOB, "Bob"),
          [CARL]: character(CARL, "Carl")
        },
        wbFolders: [],
        wbRelationTypes: [],
        wbRelations: [
          { id: "wbr_e2e_1", sourceId: ALICE, targetId: BOB, typeId: "rel-friend" },
          { id: "wbr_e2e_2", sourceId: CARL, targetId: ALICE, typeId: "rel-parent" }
        ],
        wbTimeline: [],
        writingSessions: [],
        goals: []
      }
    },
    uiState: {
      [PROJECT]: {
        openTabs: [
          { name: CH1, type: "chapter" },
          { name: ALICE, type: "world" }
        ],
        activeTab: ALICE,
        activeType: "world"
      }
    }
  };
}

// Relations enregistrees sur le disque (source>cible:type), ou null.
function diskRelations(dataDir: string): string[] | null {
  try {
    const root = readConfig(dataDir) as { projects?: Record<string, { wbRelations?: StoredRelation[] }> } | null;
    const list = root?.projects?.[PROJECT]?.wbRelations;
    if (!Array.isArray(list)) return null;
    return list.map((r) => String(r.sourceId) + ">" + String(r.targetId) + ":" + String(r.typeId));
  } catch {
    return null;
  }
}

// Ouvre le projet depuis l ecran d accueil : la fiche d Alice est affichee.
async function openSheet(page: Page): Promise<void> {
  const card = page.locator("#projectsList [role=button][aria-label=" + JSON.stringify(PROJECT) + "]");
  await expect(card).toBeVisible({ timeout: 30000 });
  await page.evaluate((key) => window.localStorage.setItem(key, "999.0.0"), WHATS_NEW_KEY);
  await page.reload();
  await expect(card).toBeVisible({ timeout: 30000 });
  await card.focus();
  await expect(async () => {
    if ((await card.page().locator("body.editor-page").count()) === 0) {
      await card.press("Enter", { timeout: 2000 });
    }
    await expect(card.page().locator("body")).toHaveClass(/editor-page/, { timeout: 5000 });
  }).toPass({ timeout: 40000 });
  await expect(page.locator("body")).toHaveClass(/editor-page/, { timeout: 30000 });
  await expect(page.locator(SECTION)).toBeVisible({ timeout: 30000 });
}

// Ouvre un menu de la fiche, filtre avec la case de recherche, puis choisit l option a la souris.
async function pick(page: Page, buttonId: string, search: string, optionText: string): Promise<void> {
  const button = page.locator("#" + buttonId);
  await button.click();
  const panel = page.locator(PANEL);
  await expect(panel).toBeVisible();
  const input = panel.locator(".ui-ss-input");
  await expect(input).toBeFocused();
  await input.fill(search);
  const option = panel.locator("[role=option]").filter({ hasText: optionText }).first();
  await expect(option).toBeVisible();
  await option.click();
  await expect(panel).toHaveCount(0);
  await expect(button).toContainText(optionText);
}

test("Relations dans la fiche : lecture, cadre d ajout, recherche, doublon, Ctrl+Z, croix et ouverture", async () => {
  test.setTimeout(150000);
  const launched = await launchApp(relationsConfig());
  try {
    const page = launched.page;
    await openSheet(page);
    const rows = page.locator(SECTION + " .wb-sheet-rel-row");
    const error = page.locator(SECTION + " .wb-sheet-rel-error");
    const form = page.locator(SECTION + " .wb-sheet-rel-form");
    const friend = ALICE + ">" + BOB + ":rel-friend";
    const parent = CARL + ">" + ALICE + ":rel-parent";
    const enemy = ALICE + ">" + CARL + ":rel-enemy";

    // 1. Les deux relations sont lues dans le bon sens, avec leur nombre.
    await expect(rows).toHaveCount(2, { timeout: 15000 });
    await expect(rows.nth(0)).toContainText("Ami(e) de");
    await expect(rows.nth(0)).toContainText("Bob");
    await expect(rows.nth(1)).toContainText("Enfant de");
    await expect(rows.nth(1)).toContainText("Carl");
    await expect(page.locator(SECTION + " .wb-sheet-section-count")).toHaveText("2");

    // 2. Le bouton ouvre le cadre d ajout ; Annuler le referme.
    await expect(form).toHaveCount(0);
    await page.locator("#wbRelOpenBtn").click();
    await expect(form).toBeVisible();
    await form.locator(".wb-sheet-rel-cancel").click();
    await expect(form).toHaveCount(0);
    await page.locator("#wbRelOpenBtn").click();
    await expect(form).toBeVisible();

    // 3. Echap ferme seulement la liste : le cadre reste ouvert.
    await page.locator("#wbRelTypeSelect").click();
    await expect(page.locator(PANEL)).toBeVisible();
    await expect(page.locator(PANEL + " .ui-ss-group").first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(PANEL)).toHaveCount(0);
    await expect(form).toBeVisible();

    // 4. Une relation qui existe deja est refusee.
    await pick(page, "wbRelTypeSelect", "ami", "Ami(e) de");
    await pick(page, "wbRelTargetSelect", "bob", "Bob");
    await page.locator("#wbRelAddBtn").click();
    await expect(error).toContainText("existe d");
    await expect(rows).toHaveCount(2);
    await expect(form).toBeVisible();

    // 5. Nouvelle relation, la fiche choisie au clavier : Alice ennemie de Carl.
    await pick(page, "wbRelTypeSelect", "ennemi", "Ennemi(e) de");
    await expect(error).toHaveCount(0);
    const target = page.locator("#wbRelTargetSelect");
    await target.click();
    const input = page.locator(PANEL + " .ui-ss-input");
    await expect(input).toBeFocused();
    await input.fill("car");
    await expect(page.locator(PANEL + " [role=option]")).toHaveCount(1);
    await page.keyboard.press("Enter");
    await expect(page.locator(PANEL)).toHaveCount(0);
    await expect(target).toContainText("Carl");
    await page.locator("#wbRelAddBtn").click();
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(2)).toContainText("Ennemi(e) de");
    await expect(form).toHaveCount(0);
    await expect.poll(() => diskRelations(launched.dataDir), { timeout: 15000 }).toEqual([friend, parent, enemy]);

    // 6. Ctrl+Z hors des menus : la nouvelle relation disparait.
    await page.locator(SECTION + " .wb-label").first().click();
    await page.keyboard.press("Control+z");
    await expect(page.locator(".wb-ws-toast")).toContainText("nouvelle relation", { timeout: 10000 });
    await expect(rows).toHaveCount(2);
    await expect.poll(() => diskRelations(launched.dataDir), { timeout: 15000 }).toEqual([friend, parent]);

    // 7. Croix (visible au survol) : la relation avec Bob est retiree.
    await rows.nth(0).hover();
    await rows.nth(0).locator(".wb-sheet-rel-remove").click();
    await expect(rows).toHaveCount(1);
    await expect(rows.nth(0)).toContainText("Carl");
    await expect.poll(() => diskRelations(launched.dataDir), { timeout: 15000 }).toEqual([parent]);

    // 8. Clic sur Carl : sa fiche s affiche dans le panneau.
    await rows.nth(0).locator(".wb-sheet-rel-other").click();
    await expect(page.locator("#wbNameInput_live_panel")).toHaveValue("Carl", { timeout: 15000 });
  } finally {
    await launched.close();
  }
});
