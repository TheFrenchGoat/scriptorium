// Atelier des cartes : apercu, rotation au clavier, selection et piece.
import { expect, test } from "@playwright/test";
import { launchApp, readConfig } from "./app";
import { novelConfigChapters, openProject } from "./projet";

const NAME = "Atelier carte";
const IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

test("atelier : apercu, fleches, selection, suppression et piece", async () => {
  const app = await launchApp(novelConfigChapters(NAME, [["Chapitre 1", ["Debut."]]], { wbFormat: 2, world: {}, wbMapImage: IMAGE }));
  try {
    const page = app.page;
    await openProject(page, NAME);
    await page.locator("#btnWbWorkspace").click();
    await page.locator("#wb-ws-tab-map").click();
    const map = page.locator(".wb-map");
    await map.locator(".wb-map-inside").click();
    await map.locator("[data-tool=bed]").click();
    const box = await map.locator(".wb-map-stage").boundingBox();
    if (!box) throw new Error("carte absente");
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.2);
    await expect(map.locator(".wb-draw-ghost")).toHaveCount(1);
    await page.keyboard.press("ArrowRight");
    await expect(map.locator(".wb-draw-ghost")).toHaveAttribute("data-turn", "1");
    await page.mouse.click(box.x + box.width * 0.2, box.y + box.height * 0.2);
    await expect(map.locator(".wb-draw-piece")).toHaveAttribute("transform", /rotate\(90\)/);
    await map.locator("[data-tool=select]").click();
    await page.mouse.click(box.x + box.width * 0.2, box.y + box.height * 0.2);
    await expect(map.locator(".wb-draw-selection")).toHaveCount(1);
    await page.keyboard.press("Control+d");
    await expect(map.locator(".wb-draw-piece")).toHaveCount(2);
    await page.keyboard.press("Delete");
    await expect(map.locator(".wb-draw-piece")).toHaveCount(1);
    await map.locator("[data-tool=room]").click();
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.4);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.8, { steps: 6 });
    await page.mouse.up();
    await expect(map.locator(".wb-draw-wall")).toHaveCount(4);
    await expect.poll(() => {
      const stored = readConfig(app.dataDir) as { projects?: Record<string, { wbMapDrawings?: Record<string, { floors?: unknown[]; walls?: unknown[]; items?: { r: number }[] }> }> } | null;
      const drawing = stored?.projects?.[NAME]?.wbMapDrawings?.main;
      return [drawing?.floors?.length, drawing?.walls?.length, drawing?.items?.length, drawing?.items?.[0]?.r].join();
    }, { timeout: 15000 }).toBe("1,4,1,1");
  } finally {
    await app.close();
  }
});
