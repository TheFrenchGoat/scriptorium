// tests/e2e/bible-fiche.spec.ts
// Lot W1 : fiche de la bible. Un champ court et un champ long sont enregistres,
// Ctrl+Z remet la valeur precedente ; un alias ajoute fait apparaitre un
// second chapitre dans "Mentionne dans", et il est surligne dans ce chapitre.

import { expect, test, type Page } from "@playwright/test";
import { launchApp, readConfig } from "./app";

const WHATS_NEW_KEY = "scriptorium.whatsNew.lastSeenVersion";
const PROJECT = "Essai bible fiche";
const CH1 = "Chapitre 1";
const CH2 = "Chapitre 2";
const ITEM_ID = "item_e2e_alice";
const STAMP = "2024-01-01T00:00:00.000Z";
const NAME_INPUT = "#wbNameInput_live";
const LONG_TEXT = "Grande, cheveux noirs.";

interface StoredItem {
  name?: unknown;
  content?: Record<string, unknown>;
  aliases?: unknown;
}

// Reglages initiaux : deux chapitres en texte simple, fiche ouverte en onglet.
function sheetConfig(): Record<string, unknown> {
  return {
    language: "fr",
    theme: "dark",
    currentProject: null,
    nativeSpellcheckEnabled: false,
    projects: {
      [PROJECT]: {
        projectType: "novel",
        wbFormat: 2,
        chapters: {
          [CH1]: "<p>Ce matin, Alice ouvre la porte.</p>",
          [CH2]: "<p>Le soir, le chat de Ali dort.</p>"
        },
        world: {
          [ITEM_ID]: {
            id: ITEM_ID,
            name: "Alice",
            wbType: "character",
            content: {},
            folderId: null,
            tags: [],
            aliases: [],
            createdAt: STAMP,
            updatedAt: STAMP
          }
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
        openTabs: [
          { name: CH1, type: "chapter" },
          { name: ITEM_ID, type: "world" }
        ],
        activeTab: ITEM_ID,
        activeType: "world"
      }
    }
  };
}

function itemOnDisk(dataDir: string): StoredItem | null {
  const root = readConfig(dataDir) as { projects?: Record<string, { world?: Record<string, StoredItem> }> } | null;
  return root?.projects?.[PROJECT]?.world?.[ITEM_ID] ?? null;
}

function fieldOnDisk(dataDir: string, key: string): string {
  const value = itemOnDisk(dataDir)?.content?.[key];
  return typeof value === "string" ? value : "";
}

function aliasesOnDisk(dataDir: string): string[] {
  const value = itemOnDisk(dataDir)?.aliases;
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

// Ouvre le projet depuis l ecran d accueil : l onglet de la fiche est affiche.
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
  await expect(page.locator(NAME_INPUT)).toBeVisible({ timeout: 30000 });
}

// Texte des mentions de la fiche dans la zone d ecriture.
async function editorMentions(page: Page): Promise<string[]> {
  return page.evaluate(
    (id) =>
      Array.from(document.querySelectorAll("#editor .wb-mention"))
        .filter((el) => el.getAttribute("data-wb-key") === id)
        .map((el) => el.textContent || ""),
    ITEM_ID
  );
}

test("Bible : champs de la fiche, Ctrl+Z, alias et chapitres mentionnes", async () => {
  test.setTimeout(120000);
  const launched = await launchApp(sheetConfig());
  try {
    const page = launched.page;
    await openSheet(page);
    const mentions = page.locator("#wbMentionsSection .wb-mentioned-chapter-btn");
    await expect(mentions).toHaveCount(1, { timeout: 15000 });
    await expect(mentions.first()).toContainText(CH1);

    // 1. Champ court (prenom) : enregistre.
    const firstname = page.locator("#wbField_firstname");
    await firstname.fill("Alice");
    await expect.poll(() => fieldOnDisk(launched.dataDir, "firstname"), { timeout: 15000 }).toBe("Alice");

    // 2. Champ long (physique) : enregistre.
    const physical = page.locator("#wbField_physical");
    await physical.fill(LONG_TEXT);
    await expect.poll(() => fieldOnDisk(launched.dataDir, "physical"), { timeout: 15000 }).toBe(LONG_TEXT);

    // 3. Ctrl+Z hors des cases : le champ long redevient vide, le prenom reste.
    await page.locator("#wbMentionsSection .wb-label").first().click();
    await expect(physical).not.toBeFocused();
    await page.keyboard.press("Control+z");
    await expect(page.locator(".wb-ws-toast")).toContainText("fiche modifi", { timeout: 10000 });
    await expect(physical).toHaveValue("");
    await expect(firstname).toHaveValue("Alice");
    await expect.poll(() => fieldOnDisk(launched.dataDir, "physical"), { timeout: 15000 }).toBe("");
    expect(fieldOnDisk(launched.dataDir, "firstname")).toBe("Alice");

    // 4. Alias : le chapitre 2 est maintenant mentionne.
    const aliases = page.locator("#wbAliasesInput");
    await aliases.fill("Ali");
    await aliases.press("Enter");
    await expect.poll(() => aliasesOnDisk(launched.dataDir), { timeout: 15000 }).toEqual(["Ali"]);
    await expect(mentions).toHaveCount(2, { timeout: 15000 });

    // 5. Clic sur le chapitre 2 : il s ouvre et l alias y est surligne.
    await mentions.filter({ hasText: CH2 }).first().click();
    await expect(page.locator("#editor")).toBeVisible({ timeout: 30000 });
    await expect.poll(() => editorMentions(page), { timeout: 15000 }).toEqual(["Ali"]);
  } finally {
    await launched.close();
  }
});
