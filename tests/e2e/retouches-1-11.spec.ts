// Menu « … » visible sans survol, decorations du parchemin, tout petit texte
// et bouton de sortie du mode concentration qui ne couvre pas l atelier.
import { expect, test } from "@playwright/test";
import { launchApp, readConfig } from "./app";
import { novelConfig, openProject } from "./projet";

const NAME = "Retouches";
const STAMP = "2026-01-01T00:00:00.000Z";
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

test("menu visible, parchemin, petit texte et mode concentration", async () => {
  const config = novelConfig(NAME, "Chapitre 1", ["Texte."]);
  Object.assign((config.projects as Record<string, Record<string, unknown>>)[NAME], {
    wbFormat: 2,
    world: { i_a: { id: "i_a", name: "Alice", wbType: "character", content: {}, folderId: null, tags: [], aliases: [], createdAt: STAMP, updatedAt: STAMP } },
    wbMapImage: PNG
  });
  const app = await launchApp(config);
  try {
    const page = app.page;
    await openProject(page, NAME);
    await expect(page.locator(".wb-side-panel-row-actions").first()).toHaveCSS("opacity", "1");

    await expect(async () => {
      await page.evaluate(() => window.dispatchEvent(new CustomEvent("scriptorium:wb-workspace", { detail: { action: "open", tab: "map" } })));
      await expect(page.locator("#wb-ws-pane-map")).toBeVisible({ timeout: 1000 });
    }).toPass();
    const map = page.locator("#wb-ws-pane-map");
    await map.locator('[data-style="parchment"]').click();
    const styles = map.locator(".wb-map-section").filter({ has: page.locator('[data-style="parchment"]') });
    await expect(styles.locator("[data-decor]")).toHaveCount(0);
    await expect(map.locator("[data-decor]")).toHaveCount(2);

    await map.locator('[data-tool="text"]').click();
    await map.locator("[data-text-input]").fill("Hameau");
    await map.locator('[data-text-size="0"]').click();
    await map.locator(".wb-map-stage").click({ position: { x: 80, y: 80 } });
    await expect.poll(() => JSON.stringify(readConfig(app.dataDir))).toContain('"w":0.008,"s":"Hameau"');

    await page.keyboard.press("F11");
    await expect(page.locator("html")).toHaveClass(/focus-mode/);
    const quit = page.locator(".toolbar-focus-btn");
    const close = page.locator(".wb-ws-close");
    await expect(async () => {
      const a = await quit.boundingBox();
      const b = await close.boundingBox();
      expect(a && b && a.y + a.height <= b.y).toBeTruthy();
    }).toPass();
    await close.click();
    await expect(page.locator(".wb-ws")).toHaveCount(0);
  } finally {
    await app.close();
  }
});
