// Nouveaux objets des cartes : routes, rivieres, tampons tournes et meubles.
import { expect, test } from "@playwright/test";
import { cleanWbDrawings } from "../../src/shared/wb-draw";
import { launchApp, readConfig } from "./app";
import { novelConfigChapters, openProject } from "./projet";

const NAME = "Objets carte";
const IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

test("objets: les nouveautes sont conservees a la relecture", () => {
  const data = { main: { strokes: [{ t: "road", w: 0.05, p: [0.1, 0.1, 0.5, 0.5] }], stamps: [{ k: "boat", x: 0.5, y: 0.5, w: 0.05, r: 3 }], items: [{ k: "bathtub", x: 0.2, y: 0.2, w: 0.07, r: 0 }] } };
  expect(cleanWbDrawings(data, [])).toEqual(data);
});

test("objets: riviere, pont tourne et cheminee", async () => {
  const app = await launchApp(novelConfigChapters(NAME, [["Chapitre 1", ["Debut."]]], { wbFormat: 2, world: {}, wbMapImage: IMAGE }));
  try {
    const page = app.page;
    await openProject(page, NAME);
    await page.locator("#btnWbWorkspace").click();
    await page.locator("#wb-ws-tab-map").click();
    const map = page.locator(".wb-map");
    const stage = async () => {
      const box = await map.locator(".wb-map-stage").boundingBox();
      if (!box) throw new Error("carte absente");
      return box;
    };
    await map.locator("[data-tool=river]").click();
    let box = await stage();
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.3);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.6, { steps: 6 });
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.4, { steps: 6 });
    await page.mouse.up();
    await expect(map.locator("path.wb-draw-stroke")).toHaveCount(1);
    await map.locator("[data-tool=bridge]").click();
    await page.keyboard.press("ArrowRight");
    box = await stage();
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.6);
    await expect(map.locator(".wb-draw-stamp")).toHaveAttribute("transform", /rotate\(90\)/);
    await map.locator(".wb-map-inside").click();
    await map.locator("[data-tool=fireplace]").click();
    box = await stage();
    await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.8);
    await expect(map.locator(".wb-draw-piece")).toHaveCount(1);
    await expect.poll(() => {
      const stored = readConfig(app.dataDir) as { projects?: Record<string, { wbMapDrawings?: Record<string, { strokes?: { t: string }[]; stamps?: { k: string; r?: number }[]; items?: { k: string }[] }> }> } | null;
      const drawing = stored?.projects?.[NAME]?.wbMapDrawings?.main;
      return [drawing?.strokes?.[0]?.t, drawing?.stamps?.[0]?.k, drawing?.stamps?.[0]?.r, drawing?.items?.[0]?.k].join();
    }, { timeout: 15000 }).toBe("river,bridge,1,fireplace");
  } finally {
    await app.close();
  }
});
