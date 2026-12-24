// Atelier, onglet Fiches: dossiers et copier-coller.
import { expect, test } from "@playwright/test";
import { launchApp } from "./app";
import { novelConfig, openProject } from "./projet";

const NAME = "Essai fiches";
const STAMP = "2026-01-01T00:00:00.000Z";

function sheet(id: string, name: string) {
  return { id, name, wbType: "character", content: {}, folderId: null, tags: [], aliases: [], createdAt: STAMP, updatedAt: STAMP };
}

test("dossiers et copier-coller dans les fiches de l atelier", async () => {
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
    const folder = view.locator(".wb-cards-folder");
    await view.locator(".wb-cards-folder-new").click();
    await view.locator("#wbCardsFolderName").fill("Famille");
    await view.locator("#wbCardsFolderCreate").click();
    await expect(folder).toHaveCount(1);
    const alice = view.locator("[data-card=item_e2e_a]");
    await alice.locator(".wb-cards-dd-btn").click();
    await alice.locator(".wb-cards-dd-option").filter({ hasText: "Famille" }).click();
    await expect(folder.locator(".wb-card")).toHaveCount(1);
    await alice.locator(".wb-card").click();
    await page.keyboard.press("Control+c");
    await page.keyboard.press("Control+v");
    await expect(cards).toHaveCount(3);
    await expect(folder.locator(".wb-card")).toHaveCount(2);
    await view.locator("[data-card=item_e2e_b] .wb-cards-duplicate").click();
    await expect(cards).toHaveCount(4);
    await view.locator(".wb-cards-folder-delete").click();
    await view.locator(".wb-cards-folder-delete").click();
    await expect(folder).toHaveCount(0);
    await expect(cards).toHaveCount(4);
  } finally {
    await app.close();
  }
});
