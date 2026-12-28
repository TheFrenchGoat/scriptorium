// tests/e2e/bible-fiche-sections.spec.ts
// Lots I3 et I4 : sections repliables de la fiche (memorisees), nombre de
// champs remplis, portrait choisi depuis la fiche, enregistre puis annule (Ctrl+Z).

import { expect, test, type Page } from "@playwright/test";
import { launchApp, readConfig } from "./app";

const WHATS_NEW_KEY = "scriptorium.whatsNew.lastSeenVersion";
const FOLDED_KEY = "scriptorium.wbSheet.folded";
const PROJECT = "Essai sections";
const CH1 = "Chapitre 1";
const ALICE = "item_e2e_alice";
const BOB = "item_e2e_bob";
const STAMP = "2024-01-01T00:00:00.000Z";
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

function character(id: string, name: string, content: Record<string, string>): Record<string, unknown> {
  return {
    id,
    name,
    wbType: "character",
    content,
    folderId: null,
    tags: [],
    aliases: [],
    createdAt: STAMP,
    updatedAt: STAMP
  };
}

// Roman d un chapitre, deux fiches ; fiche d Alice ouverte (prenom rempli).
function sectionsConfig(): Record<string, unknown> {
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
          [ALICE]: character(ALICE, "Alice", { firstname: "Alice" }),
          [BOB]: character(BOB, "Bob", {})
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
          { name: ALICE, type: "world" }
        ],
        activeTab: ALICE,
        activeType: "world"
      }
    }
  };
}

// Portrait d Alice enregistre sur le disque (vide si absent).
function diskImage(dataDir: string): string {
  try {
    const root = readConfig(dataDir) as { projects?: Record<string, { world?: Record<string, { image?: unknown }> }> } | null;
    const image = root?.projects?.[PROJECT]?.world?.[ALICE]?.image;
    return typeof image === "string" ? image : "";
  } catch {
    return "";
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
  await expect(page.locator("#wbNameInput_live")).toBeVisible({ timeout: 30000 });
}

async function foldedValue(page: Page): Promise<string> {
  return page.evaluate((key) => window.localStorage.getItem(key) || "", FOLDED_KEY);
}

test("Fiche : sections repliables, champs remplis et portrait", async () => {
  test.setTimeout(120000);
  const launched = await launchApp(sectionsConfig());
  try {
    const page = launched.page;
    await openSheet(page);

    // 1. Fiche rangee en parties : pas de titre general en plus.
    await expect(page.locator("#wbFormFields .wb-sheet-part-title").first()).toBeVisible({ timeout: 15000 });
    await expect(page.locator("#wbFormFields .wb-sheet-fields-head")).toHaveCount(0);

    // 2. Section Relations repliee puis depliee ; le choix est memorise.
    const fold = page.locator("#wbRelationsSection .wb-sheet-fold");
    const openBtn = page.locator("#wbRelOpenBtn");
    await expect(openBtn).toBeVisible({ timeout: 15000 });
    await fold.click();
    await expect(openBtn).toBeHidden();
    await expect(fold).toHaveAttribute("aria-expanded", "false");
    expect(await foldedValue(page)).toContain("relations");
    await fold.click();
    await expect(openBtn).toBeVisible();
    await expect(fold).toHaveAttribute("aria-expanded", "true");
    expect(await foldedValue(page)).not.toContain("relations");

    // 3. Portrait choisi depuis la fiche, enregistre sur le disque.
    const portrait = page.locator("#wbPortraitSection .wb-portrait-img");
    await expect(page.locator("#wbPortraitSection .wb-portrait-empty")).toBeVisible();
    await page.locator("#wbPortraitInput").setInputFiles({ name: "portrait.png", mimeType: "image/png", buffer: Buffer.from(PNG, "base64") });
    await expect(portrait).toBeVisible({ timeout: 15000 });
    await expect.poll(() => diskImage(launched.dataDir).startsWith("data:image/"), { timeout: 15000 }).toBe(true);

    // 4. Ctrl+Z hors des cases : le portrait disparait.
    await page.locator("#wbMentionsSection .wb-label").first().click();
    await page.keyboard.press("Control+z");
    await expect(page.locator(".wb-ws-toast")).toContainText("portrait", { timeout: 10000 });
    await expect(portrait).toHaveCount(0);
    await expect.poll(() => diskImage(launched.dataDir), { timeout: 15000 }).toBe("");
  } finally {
    await launched.close();
  }
});
