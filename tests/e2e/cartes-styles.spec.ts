// Style parchemin des cartes.
import { expect, test } from "@playwright/test";
import { cleanWbDrawings } from "../../src/shared/wb-draw";
import { launchApp, readConfig } from "./app";
import { novelConfigChapters, openProject } from "./projet";

const NAME = "Style carte";
const IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

test("style: conserve a la relecture meme sans dessin", () => {
  const cleaned = cleanWbDrawings({ main: { strokes: [], stamps: [], style: "parchment" } }, []);
  expect(cleaned?.main?.style).toBe("parchment");
  expect(cleanWbDrawings({ main: { strokes: [], stamps: [], style: "autre" } }, [])).toBeUndefined();
});

test("style: passer en parchemin, poser un chateau, revenir en couleurs", async () => {
  const app = await launchApp(novelConfigChapters(NAME, [["Chapitre 1", ["Debut."]]], { wbFormat: 2, world: {}, wbMapImage: IMAGE }));
  try {
    const page = app.page;
    await openProject(page, NAME);
    await page.locator("#btnWbWorkspace").click();
    await page.locator("#wb-ws-tab-map").click();
    const map = page.locator(".wb-map");
    await map.locator("[data-style=parchment]").click();
    await expect(map.locator(".wb-map-frame")).toHaveCount(1);
    await expect(map.locator(".wb-map-title")).toHaveText("Carte principale");
    await map.locator("[data-tool=castle]").click();
    const box = await map.locator(".wb-map-stage").boundingBox();
    if (!box) throw new Error("carte absente");
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await expect(map.locator(".wb-draw-stamp")).toHaveCount(1);
    await expect.poll(() => {
      const stored = readConfig(app.dataDir) as { projects?: Record<string, { wbMapDrawings?: Record<string, { style?: string; stamps?: unknown[] }> }> } | null;
      const drawing = stored?.projects?.[NAME]?.wbMapDrawings?.main;
      return [drawing?.style, drawing?.stamps?.length].join();
    }, { timeout: 15000 }).toBe("parchment,1");
    await map.locator("[data-style=color]").click();
    await expect(map.locator(".wb-map-frame")).toHaveCount(0);
    await expect(map.locator(".wb-draw-stamp")).toHaveCount(1);
  } finally {
    await app.close();
  }
});
