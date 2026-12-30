// Atelier, onglet Fiches : explorateur de dossiers.
import { expect, test } from "@playwright/test";
import { launchApp } from "./app";
import { novelConfig, openProject } from "./projet";

const NAME = "Essai fiches";
const STAMP = "2026-01-01T00:00:00.000Z";

function sheet(id: string, name: string) {
  return { id, name, wbType: "character", content: {}, folderId: null, tags: [], aliases: [], createdAt: STAMP, updatedAt: STAMP };
}

test("explorateur des fiches : dossiers, glisser, copier, couper, supprimer", async () => {
  const config = novelConfig(NAME, "Chapitre 1", ["Il etait une fois."]);
  const project = (config.projects as Record<string, Record<string, unknown>>)[NAME];
  if (!project) throw new Error("projet absent");
  project.wbFormat = 2;
  project.world = { item_e2e_a: sheet("item_e2e_a", "Alice"), item_e2e_b: sheet("item_e2e_b", "Bob") };
  const app = await launchApp(config);
  try {
    const page = app.page;
    await openProject(page, NAME);
    const view = page.locator(".wb-cards-overlay");
    await expect(async () => {
      await page.evaluate(() => window.dispatchEvent(new CustomEvent("scriptorium:wb-workspace", { detail: { action: "open", tab: "cards" } })));
      await expect(view).toBeVisible({ timeout: 1000 });
    }).toPass();
    const cards = view.locator(".wb-card");
    const tiles = view.locator(".wb-cards-tile");
    const rename = view.locator(".wb-explorer-rename");
    await view.locator(".wb-cards-folder-new").click();
    await rename.fill("Famille");
    await rename.press("Enter");
    await expect(tiles).toContainText("Famille");
    const transfer = await page.evaluateHandle(() => new DataTransfer());
    await view.locator("[data-card=item_e2e_a]").dispatchEvent("dragstart", { dataTransfer: transfer });
    await tiles.dispatchEvent("dragover", { dataTransfer: transfer });
    await tiles.dispatchEvent("drop", { dataTransfer: transfer });
    await expect(cards).toHaveCount(1);
    await view.locator("[data-card=item_e2e_b] .wb-card").click();
    await page.keyboard.press("Control+c");
    await page.keyboard.press("Control+v");
    await expect(cards).toHaveCount(2);
    await tiles.dblclick();
    await expect(cards).toHaveCount(1);
    await view.locator("[data-card=item_e2e_a] .wb-card").click();
    await page.keyboard.press("Control+x");
    await view.locator(".wb-cards-back").click();
    await page.keyboard.press("Control+v");
    await expect(cards).toHaveCount(3);
    await tiles.dblclick();
    await expect(cards).toHaveCount(0);
    await view.locator(".wb-cards-folder-new").click();
    await rename.press("Enter");
    await expect(tiles).toHaveCount(1);
    await view.locator(".wb-cards-back").click();
    await tiles.click();
    await page.keyboard.press("Control+c");
    await page.keyboard.press("Control+v");
    await expect(tiles).toHaveCount(2);
    await tiles.first().click();
    await page.keyboard.press("Delete");
    await page.getByRole("button", { name: "Confirmer" }).click();
    await expect(tiles).toHaveCount(2);
    await tiles.first().click({ button: "right" });
    await expect(view.locator(".wb-explorer-menu")).toBeVisible();
  } finally {
    await app.close();
  }
});
