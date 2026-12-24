// Continent en un geste, titre et boussole deplacables.
import { expect, test } from "@playwright/test";
import { cleanWbDrawings, eraseWbAt } from "../../src/shared/wb-draw";
import { launchApp, readConfig } from "./app";
import { novelConfigChapters, openProject } from "./projet";

const NAME = "Continent";
const IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

test("continent : donnees nettoyees et gomme", () => {
  const land = { p: [0.1, 0.1, 0.9, 0.1, 0.5, 0.9] };
  const decor = { title: false as const, compass: { x: 0.5, y: 0.5 } };
  const drawing = cleanWbDrawings({ main: { style: "parchment", strokes: [], stamps: [], lands: [land, { p: [0, 0] }], decor } }, [])?.main;
  expect(drawing).toEqual({ style: "parchment", strokes: [], stamps: [], lands: [land], decor });
  if (!drawing) throw new Error("dessin absent");
  expect(eraseWbAt(drawing, 0.5, 0.4, 1)?.lands?.length).toBe(0);
  expect(eraseWbAt(drawing, 0.05, 0.9, 1)).toBeNull();
});

test("continent : tracer, deplacer la boussole et masquer le titre", async () => {
  const app = await launchApp(novelConfigChapters(NAME, [["Chapitre 1", ["Debut."]]], { wbFormat: 2, world: {}, wbMapImage: IMAGE }));
  try {
    const page = app.page;
    await openProject(page, NAME);
    await page.locator("#btnWbWorkspace").click();
    await page.locator("#wb-ws-tab-map").click();
    const map = page.locator(".wb-map");
    await map.locator("[data-tool=land]").click();
    const box = await map.locator(".wb-map-stage").boundingBox();
    if (!box) throw new Error("carte absente");
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.4);
    await page.mouse.down();
    for (const [x, y] of [[0.6, 0.35], [0.7, 0.7], [0.45, 0.8], [0.2, 0.65]] as const) {
      await page.mouse.move(box.x + box.width * x, box.y + box.height * y, { steps: 5 });
    }
    await page.mouse.up();
    await expect(map.locator(".wb-draw-land")).toHaveCount(1);
    await map.locator("[data-style=parchment]").click();
    await expect(map.locator(".wb-map-compass")).toHaveCount(1);
    await map.locator("[data-tool=select]").click();
    const after = await map.locator(".wb-map-stage").boundingBox();
    if (!after) throw new Error("carte absente");
    await page.mouse.move(after.x + after.width * 0.92, after.y + after.height * 0.092);
    await page.mouse.down();
    await page.mouse.move(after.x + after.width * 0.6, after.y + after.height * 0.2, { steps: 6 });
    await page.mouse.up();
    await map.locator("[data-decor=title]").click();
    await expect(map.locator(".wb-map-title-box")).toHaveCount(0);
    await expect.poll(() => {
      const stored = readConfig(app.dataDir) as { projects?: Record<string, { wbMapDrawings?: Record<string, { lands?: unknown[]; decor?: { title?: unknown; compass?: { x: number } } }> }> } | null;
      const drawing = stored?.projects?.[NAME]?.wbMapDrawings?.main;
      const x = drawing?.decor?.compass?.x ?? 0;
      return [drawing?.lands?.length, drawing?.decor?.title, x > 0.55 && x < 0.65].join();
    }, { timeout: 15000 }).toBe("1,false,true");
  } finally {
    await app.close();
  }
});
