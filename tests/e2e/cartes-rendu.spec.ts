// Rendu des cartes : textures, ombres et export en image.
import { expect, test } from "@playwright/test";
import { launchApp } from "./app";
import { novelConfigChapters, openProject } from "./projet";

const NAME = "Rendu carte";
const STAMP = "2026-01-01T00:00:00.000Z";
const IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const DATA = {
  wbFormat: 2,
  world: { item_port: { id: "item_port", name: "Port", wbType: "place", content: {}, folderId: null, tags: [], aliases: [], createdAt: STAMP, updatedAt: STAMP } },
  wbMapImage: IMAGE,
  wbMapPins: { item_port: { x: 0.3, y: 0.3 } },
  wbMapDrawings: { main: { strokes: [{ t: "sea", w: 0.1, p: [0.1, 0.7, 0.9, 0.7] }], stamps: [{ k: "castle", x: 0.6, y: 0.3, w: 0.08 }], floors: [{ k: "wood", x: 0.1, y: 0.1, w: 0.2, h: 0.2 }], items: [{ k: "bed", x: 0.2, y: 0.2, w: 0.07, r: 0 }] } }
};

test("rendu : textures, ombres et export en image", async () => {
  const app = await launchApp(novelConfigChapters(NAME, [["Chapitre 1", ["Debut."]]], DATA));
  try {
    const page = app.page;
    await openProject(page, NAME);
    await page.locator("#btnWbWorkspace").click();
    await page.locator("#wb-ws-tab-map").click();
    const map = page.locator(".wb-map");
    await expect(map.locator(".wb-draw-stroke")).toHaveAttribute("stroke", "url(#wb-terrain-sea)");
    await expect(map.locator("#wb-shadow-stamps")).toHaveCount(1);
    await expect(map.locator("#wb-shadow-items")).toHaveCount(1);
    await page.evaluate(() => {
      HTMLAnchorElement.prototype.click = function () {
        (window as unknown as { exported?: string }).exported = this.download + "|" + this.href.slice(0, 5);
      };
    });
    await map.locator(".wb-map-export").click();
    await map.locator("[data-export-go]").click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { exported?: string }).exported || "")).toBe("Carte principale.png|blob:");
  } finally {
    await app.close();
  }
});
