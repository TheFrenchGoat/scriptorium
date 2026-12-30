// Interieurs: sols, mobilier et lien avec un lieu.
import { expect, test } from "@playwright/test";
import { cleanWbDrawings, eraseWbAt } from "../../src/shared/wb-draw";
import { cleanWbMaps } from "../../src/shared/wb-map";
import { launchApp, readConfig } from "./app";
import { novelConfigChapters, openProject } from "./projet";

const NAME = "Interieurs";
const STAMP = "2026-01-01T00:00:00.000Z";
const IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

test("interieurs: donnees nettoyees et gomme", () => {
  const floor = { k: "wood", x: 0.1, y: 0.1, w: 0.5, h: 0.5 };
  const bed = { k: "bed", x: 0.3, y: 0.3, w: 0.1, r: 1 };
  const cleaned = cleanWbDrawings({ main: { floors: [floor, { k: "lave" }], items: [bed, { k: "trone" }] } }, []);
  const drawing = cleaned?.main;
  if (!drawing) throw new Error("dessin absent");
  expect(drawing).toEqual({ strokes: [], stamps: [], floors: [floor], items: [bed] });
  const first = eraseWbAt(drawing, 0.3, 0.3, 1);
  expect([first?.items?.length, first?.floors?.length]).toEqual([0, 1]);
  expect(eraseWbAt(drawing, 0.55, 0.55, 1)?.floors?.length).toBe(0);
  const maps = cleanWbMaps([{ id: "a", name: "A", place: "p" }, { id: "b", name: "B", place: "x" }], new Set(["p"]));
  expect(maps?.map((map) => map.place ?? "")).toEqual(["p", ""]);
});

test("interieurs: meubler une carte et y entrer depuis le lieu", async () => {
  const port = { id: "item_port", name: "Auberge", wbType: "place", content: {}, folderId: null, tags: [], aliases: [], createdAt: STAMP, updatedAt: STAMP };
  const app = await launchApp(novelConfigChapters(NAME, [["Chapitre 1", ["Debut."]]], {
    wbFormat: 2,
    world: { item_port: port },
    wbMapImage: IMAGE,
    wbMapPins: { item_port: { x: 0.3, y: 0.3 } },
    wbMaps: [{ id: "salle", name: "La salle", image: IMAGE }]
  }));
  try {
    const page = app.page;
    await openProject(page, NAME);
    await page.locator("#btnWbWorkspace").click();
    await page.locator("#wb-ws-tab-map").click();
    const map = page.locator(".wb-map");
    await map.locator("[data-map=salle]").click();
    await map.locator("#wbMapPlaceLink").click();
    await page.locator(".ui-ss-panel .ui-select-option").nth(1).click();
    await map.locator(".wb-map-inside").click();
    await expect(map.locator("[data-tool=sea]")).toBeHidden();
    await map.locator("[data-tool=wood]").click();
    const stage = map.locator(".wb-map-stage");
    await stage.scrollIntoViewIfNeeded();
    const box = await stage.boundingBox();
    if (!box) throw new Error("carte absente");
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.6, { steps: 8 });
    await page.mouse.up();
    await expect(map.locator(".wb-draw-floor")).toHaveCount(1);
    await map.locator("[data-tool=bed]").click();
    await stage.click({ position: { x: box.width * 0.4, y: box.height * 0.4 } });
    await expect(map.locator(".wb-draw-piece")).toHaveCount(1);
    await map.locator("[data-map=main]").click();
    await map.locator("[data-pin=item_port] .wb-map-enter").click();
    await expect(map.locator("[data-map=salle]")).toHaveClass(/is-active/);
    await expect(map.locator(".wb-draw-piece")).toHaveCount(1);
    await expect.poll(() => {
      const stored = readConfig(app.dataDir) as { projects?: Record<string, { wbMaps?: { place?: string }[]; wbMapDrawings?: Record<string, { floors?: unknown[]; items?: unknown[] }> }> } | null;
      const project = stored?.projects?.[NAME];
      const drawing = project?.wbMapDrawings?.salle;
      return [project?.wbMaps?.[0]?.place, drawing?.floors?.length, drawing?.items?.length].join();
    }, { timeout: 15000 }).toBe("item_port,1,1");
  } finally {
    await app.close();
  }
});
