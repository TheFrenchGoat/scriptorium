// tests/e2e/bible-etiquettes.spec.ts
// Lot W2 : etiquettes des fiches. Ajout avec Entree, Ctrl+Z, croix d une
// pastille, pastilles sur les cartes de l atelier, recherche et filtre par
// etiquette. Les libelles commencent par une majuscule.

import { expect, test, type Page } from "@playwright/test";
import { launchApp, readConfig } from "./app";

const WHATS_NEW_KEY = "scriptorium.whatsNew.lastSeenVersion";
const PROJECT = "Essai etiquettes";
const CH1 = "Chapitre 1";
const ALICE = "item_e2e_alice";
const BOB = "item_e2e_bob";
const STAMP = "2024-01-01T00:00:00.000Z";
const TAGS_INPUT = "#wbTagsInput";
const CHIPS = "#wbTagsSection .wb-tag-chip";
const E_UP = String.fromCharCode(201);
const SECTION_LABEL = E_UP + "tiquettes";
const TAG_LABEL = E_UP + "tiquette";

function sheet(id: string, name: string, tags: string[]): Record<string, unknown> {
  return {
    id,
    name,
    wbType: "character",
    content: {},
    folderId: null,
    tags,
    aliases: [],
    createdAt: STAMP,
    updatedAt: STAMP
  };
}

// Reglages initiaux : un roman, deux fiches (Bob a deja une etiquette), fiche d Alice ouverte.
function tagsConfig(): Record<string, unknown> {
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
        world: { [ALICE]: sheet(ALICE, "Alice", []), [BOB]: sheet(BOB, "Bob", ["tome 1"]) },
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

// Etiquettes d Alice enregistrees sur le disque, ou null.
function diskTags(dataDir: string): string[] | null {
  try {
    const root = readConfig(dataDir) as { projects?: Record<string, { world?: Record<string, { tags?: unknown }> }> } | null;
    const tags = root?.projects?.[PROJECT]?.world?.[ALICE]?.tags;
    return Array.isArray(tags) ? tags.map((tag) => String(tag)) : null;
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
  await expect(page.locator(TAGS_INPUT)).toBeVisible({ timeout: 30000 });
}

// Texte des pastilles de la fiche affichee.
async function chipTexts(page: Page): Promise<string[]> {
  const texts = await page.locator(CHIPS).allTextContents();
  return texts.map((text) => text.trim());
}

test("Etiquettes : fiche, Ctrl+Z, croix, cartes, recherche et filtre", async () => {
  test.setTimeout(120000);
  const launched = await launchApp(tagsConfig());
  try {
    const page = launched.page;
    await openSheet(page);
    const input = page.locator(TAGS_INPUT);
    await expect(page.locator("#wbTagsSection .wb-label")).toHaveText(SECTION_LABEL);

    // 1. Deux etiquettes ajoutees avec Entree.
    await input.click();
    await input.fill("antagoniste");
    await input.press("Enter");
    await expect.poll(() => chipTexts(page)).toEqual(["antagoniste"]);
    await expect(input).toHaveValue("");
    await input.fill("tome 2");
    await input.press("Enter");
    await expect.poll(() => chipTexts(page)).toEqual(["antagoniste", "tome 2"]);
    await expect.poll(() => diskTags(launched.dataDir), { timeout: 15000 }).toEqual(["antagoniste", "tome 2"]);

    // 2. Ctrl+Z hors de la case : la derniere etiquette est retiree.
    await page.locator("#wbMentionsSection .wb-label").first().click();
    await expect(input).not.toBeFocused();
    await page.keyboard.press("Control+z");
    await expect.poll(() => chipTexts(page), { timeout: 10000 }).toEqual(["antagoniste"]);
    await expect.poll(() => diskTags(launched.dataDir), { timeout: 15000 }).toEqual(["antagoniste"]);

    // 3. Croix de la pastille, puis nouvelle etiquette.
    await page.locator("#wbTagsSection .wb-tag-remove").first().click();
    await expect.poll(() => chipTexts(page)).toEqual([]);
    await expect.poll(() => diskTags(launched.dataDir), { timeout: 15000 }).toEqual([]);
    await input.fill("tome 2");
    await input.press("Enter");
    await expect.poll(() => diskTags(launched.dataDir), { timeout: 15000 }).toEqual(["tome 2"]);

    // 4. Cartes de l atelier : pastilles, recherche, filtre par etiquette.
    await page.locator("#btnWbWorkspace").click();
    await page.locator("#wb-ws-tab-cards").click();
    const pane = page.locator("#wb-ws-pane-cards");
    const cards = pane.locator(".wb-card");
    await expect(cards).toHaveCount(2, { timeout: 15000 });
    await expect(cards.filter({ hasText: "Alice" }).locator(".wb-tag-chip")).toHaveText(["tome 2"]);
    const search = pane.locator(".wb-cards-search");
    await search.fill("tome 1");
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText("Bob");
    await search.fill("");
    await expect(cards).toHaveCount(2);
    const filter = pane.locator("button[aria-label=" + JSON.stringify(TAG_LABEL) + "]");
    await expect(filter).toBeVisible();
    await filter.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(filter).toContainText("tome 1");
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText("Bob");
  } finally {
    await launched.close();
  }
});
