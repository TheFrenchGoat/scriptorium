// Dossiers de fiches : creer, ranger, replier, supprimer, annuler.
import { expect, test } from "@playwright/test";
import { launchApp, readConfig } from "./app";
import { novelConfig, openProject } from "./projet";

const NAME = "Essai dossiers";
const STAMP = "2026-01-01T00:00:00.000Z";

function sheet(id: string, name: string) {
  return { id, name, wbType: "character", content: {}, folderId: null, tags: [], aliases: [], createdAt: STAMP, updatedAt: STAMP };
}

interface Stored {
  projects?: Record<string, { wbFolders?: { id: string }[]; world?: Record<string, { folderId: string | null }> }>;
}

test("dossiers de fiches", async () => {
  const config = novelConfig(NAME, "Chapitre 1", ["Il etait une fois."]);
  const project = (config.projects as Record<string, Record<string, unknown>>)[NAME];
  if (!project) throw new Error("projet absent");
  project.wbFormat = 2;
  project.world = { item_e2e_a: sheet("item_e2e_a", "Alice"), item_e2e_b: sheet("item_e2e_b", "Bob") };
  const app = await launchApp(config);
  try {
    const page = app.page;
    await openProject(page, NAME);
    const folders = page.locator(".wb-folder-row");
    const inside = page.locator(".wb-folder-list");
    const alice = page.locator(".wb-side-panel-row").filter({ hasText: "Alice" });
    await page.locator(".wb-folder-new").click();
    await page.locator("#wbFolderNameInput").fill("Famille");
    await page.locator("#wbFolderConfirm").click();
    await expect(folders).toHaveCount(1);
    await alice.hover();
    await alice.locator(".wb-side-panel-menu").click();
    await page.locator(".ui-popmenu .wb-folder-move").click();
    await page.locator(".wb-folder-choice").filter({ hasText: "Famille" }).click();
    await expect(inside).toContainText("Alice");
    await expect(inside).not.toContainText("Bob");
    await page.locator(".wb-folder-toggle").click();
    await expect(inside).toHaveCount(0);
    await page.locator(".wb-folder-toggle").click();
    await expect(inside).toContainText("Alice");
    await expect.poll(() => {
      const stored = (readConfig(app.dataDir) as Stored | null)?.projects?.[NAME];
      return [stored?.wbFolders?.length, typeof stored?.world?.item_e2e_a?.folderId];
    }).toEqual([1, "string"]);
    await page.locator(".wb-folder-head").hover();
    await page.locator(".wb-folder-menu").click();
    await page.locator(".ui-popmenu .wb-folder-delete").click();
    await page.getByRole("button", { name: "Confirmer" }).click();
    await expect(folders).toHaveCount(0);
    await expect(alice).toHaveCount(1);
    await page.locator(".wb-side-panel-list").click({ position: { x: 2, y: 2 } });
    await page.keyboard.press("Control+z");
    await expect(folders).toHaveCount(1);
    await expect(inside).toContainText("Alice");
  } finally {
    await app.close();
  }
});
