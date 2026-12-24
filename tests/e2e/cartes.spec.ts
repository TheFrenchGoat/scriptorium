// Plusieurs cartes par projet.
import { expect, test } from "@playwright/test";
import { sanitizeProjectData } from "../../src/shared/sanitize";
import { launchApp, readConfig } from "./app";
import { novelConfigChapters, openProject } from "./projet";

const NAME = "Cartes";
const STAMP = "2026-01-01T00:00:00.000Z";
const IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

function place(id: string, name: string) {
  return { id, name, wbType: "place", content: {}, folderId: null, tags: [], aliases: [], createdAt: STAMP, updatedAt: STAMP };
}

const DATA = {
  wbFormat: 2,
  world: { item_port: place("item_port", "Port"), item_tour: place("item_tour", "Tour") },
  wbMapImage: IMAGE,
  wbMapPins: { item_port: { x: 0.3, y: 0.3 } },
  wbMaps: [{ id: "ville", name: "La ville", image: IMAGE, pins: { item_tour: { x: 0.5, y: 0.5 }, inconnu: { x: 0, y: 0 } } }]
};

test("cartes : conservees et nettoyees a la relecture", () => {
  const cleaned = sanitizeProjectData({ ...DATA, chapters: {}, wbMapName: " Monde " });
  expect(cleaned.wbMapName).toBe("Monde");
  expect(cleaned.wbMaps?.map((map) => map.name)).toEqual(["La ville"]);
  expect(Object.keys(cleaned.wbMaps?.[0]?.pins ?? {})).toEqual(["item_tour"]);
});

test("cartes : passer d une carte a l autre et creer une page vierge", async () => {
  const app = await launchApp(novelConfigChapters(NAME, [["Chapitre 1", ["Debut."]]], DATA));
  try {
    const page = app.page;
    await openProject(page, NAME);
    await page.locator("#btnWbWorkspace").click();
    await page.locator("#wb-ws-tab-map").click();
    const map = page.locator(".wb-map");
    await expect(map.locator("[data-pin=item_port]")).toHaveCount(1);
    await map.locator("[data-map=ville]").click();
    await expect(map.locator("[data-pin=item_tour]")).toHaveCount(1);
    await expect(map.locator("[data-pin=item_port]")).toHaveCount(0);
    await map.locator(".wb-map-new").click();
    await map.locator(".wb-map-blank").click();
    await expect(map.locator(".wb-map-stage > img")).toBeVisible();
    await map.locator("[data-place=item_port]").click();
    await map.locator(".wb-map-stage").click({ position: { x: 60, y: 60 } });
    await expect(map.locator("[data-pin=item_port]")).toHaveCount(1);
    await expect.poll(() => {
      const stored = readConfig(app.dataDir) as { projects?: Record<string, { wbMapImage?: string; wbMaps?: { image?: string; pins?: object }[] }> } | null;
      const project = stored?.projects?.[NAME];
      const added = project?.wbMaps?.[1];
      return [Boolean(project?.wbMapImage), project?.wbMaps?.length, Boolean(added?.image), Object.keys(added?.pins ?? {}).join()].join();
    }, { timeout: 15000 }).toBe("true,2,true,item_port");
  } finally {
    await app.close();
  }
});
