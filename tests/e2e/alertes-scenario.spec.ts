// Alertes de coherence dans un scenario.
import { expect, test } from "@playwright/test";
import { launchApp } from "./app";

const NAME = "Essai alertes scenario";
const STAMP = "2026-01-01T00:00:00.000Z";

function scene(id: string, text: string): Record<string, unknown> {
  return {
    id,
    workingTitle: "",
    heading: { id: id + "_h", type: "scene-heading", mode: "structured", interiorExterior: "INT.", customInteriorExterior: "", location: "MAISON", timeOfDay: "JOUR" },
    elements: [{ id: id + "_e", type: "action", html: text }]
  };
}

function config(): Record<string, unknown> {
  const alice = { id: "item_e2e_a", name: "Alice", wbType: "character", content: {}, folderId: null, tags: [], aliases: [], states: [{ id: "s1", at: "scene_un", field: "@death", value: "" }], createdAt: STAMP, updatedAt: STAMP };
  const screenplay = {
    version: 1,
    settings: { conventionLanguage: "fr", pageFormat: "a4" },
    titlePage: { enabled: false },
    scenes: [scene("scene_un", "Le silence."), scene("scene_deux", "Alice entre.")]
  };
  return {
    language: "fr",
    theme: "dark",
    currentProject: null,
    nativeSpellcheckEnabled: false,
    projects: {
      [NAME]: { projectType: "screenplay", chapters: {}, screenplay, wbFormat: 2, world: { item_e2e_a: alice }, wbFolders: [], wbRelationTypes: [], wbRelations: [], wbTimeline: [], writingSessions: [], goals: [] }
    },
    uiState: {}
  };
}

test("scenario: un mort cite dans une scene plus tard est signale", async () => {
  const app = await launchApp(config());
  try {
    const page = app.page;
    const card = page.locator("#projectsList").getByRole("button", { name: NAME, exact: true });
    await expect(card).toBeVisible({ timeout: 30000 });
    await page.evaluate(() => window.localStorage.setItem("scriptorium.whatsNew.lastSeenVersion", "999.0.0"));
    await page.reload();
    await expect(card).toBeVisible({ timeout: 30000 });
    await card.focus();
    await expect(async () => {
      if ((await page.locator("body.editor-page").count()) === 0) await card.press("Enter", { timeout: 2000 });
      await expect(page.locator("body")).toHaveClass(/editor-page/, { timeout: 5000 });
    }).toPass({ timeout: 40000 });
    const view = page.locator(".wb-cards-overlay");
    await expect(async () => {
      await page.evaluate(() => window.dispatchEvent(new CustomEvent("scriptorium:wb-workspace", { detail: { action: "open", tab: "cards" } })));
      await expect(view).toBeVisible({ timeout: 1000 });
    }).toPass();
    await view.locator(".wb-alerts summary").click();
    await expect(view.locator(".wb-alerts li")).toHaveCount(1);
    await expect(view.locator(".wb-alerts li")).toContainText("Alice");
    await view.locator(".wb-alerts-ignore").click();
    await expect(view.locator(".wb-alerts-ignore")).toHaveCount(0);
  } finally {
    await app.close();
  }
});
