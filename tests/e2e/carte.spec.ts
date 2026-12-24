// Carte et trajets (1.8).
import { test, expect } from "@playwright/test";
import { launchApp, readConfig } from "./app";
import { novelConfigChapters, openProject } from "./projet";
import { cleanWbMapPins, wbRoute } from "../../src/shared/wb-map";

const NAME = "Carte";
const STAMP = "2026-01-01T00:00:00.000Z";
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

function sheet(id: string, name: string, wbType: string, states?: unknown[]) {
  return { id, name, wbType, content: {}, folderId: null, tags: [], aliases: [], createdAt: STAMP, updatedAt: STAMP, ...(states ? { states } : {}) };
}

test("carte : positions nettoyees et trajet dans l ordre du livre", async () => {
  expect(cleanWbMapPins({ a: { x: 2, y: -1 }, b: { x: 0, y: 0 } }, new Set(["a"]))).toEqual({ a: { x: 1, y: 0 } });
  const states = [{ id: "2", at: "Deux", field: "@place", value: "tour" }, { id: "1", at: "Un", field: "@place", value: "port" }];
  expect(wbRoute(states, ["Un", "Deux"], null).map((step) => step.place)).toEqual(["port", "tour"]);
  expect(wbRoute(states, ["Un", "Deux"], "Un").map((step) => step.place)).toEqual(["port"]);
});

test("carte : image importee, lieu place et trajet affiche", async () => {
  const config = novelConfigChapters(NAME, [["Chapitre 1", ["Debut."]], ["Chapitre 2", ["Suite."]]], {
    wbFormat: 2,
    world: {
      item_port: sheet("item_port", "Port", "place"),
      item_tour: sheet("item_tour", "Tour", "place"),
      item_mine: sheet("item_mine", "Mine", "place"),
      item_alice: sheet("item_alice", "Alice", "character", [
        { id: "s1", at: "Chapitre 1", field: "@place", value: "item_port" },
        { id: "s2", at: "Chapitre 2", field: "@place", value: "item_tour" }
      ])
    },
    wbMapPins: { item_port: { x: 0.3, y: 0.2 }, item_tour: { x: 0.5, y: 0.25 } }
  });
  const app = await launchApp(config);
  try {
    const page = app.page;
    await openProject(page, NAME);
    await page.locator("#btnWbWorkspace").click();
    await page.locator("#wb-ws-tab-map").click();
    const map = page.locator(".wb-map");
    await map.locator(".wb-map-input").setInputFiles({ name: "monde.png", mimeType: "image/png", buffer: Buffer.from(PNG, "base64") });
    await expect(map.locator(".wb-map-pin")).toHaveCount(2);
    await map.locator("[data-place=item_mine]").click();
    await map.locator(".wb-map-stage").click({ position: { x: 60, y: 60 } });
    await expect(map.locator(".wb-map-pin")).toHaveCount(3);
    await map.locator("[data-traveler=item_alice]").click();
    await expect(map.locator(".wb-map-route li")).toHaveCount(1);
    await map.locator(".wb-map-check input").uncheck();
    await expect(map.locator(".wb-map-route li")).toHaveCount(2);
    await expect(map.locator(".wb-map-lines polyline")).toHaveCount(1);
    await expect.poll(() => {
      const stored = readConfig(app.dataDir) as { projects?: Record<string, { wbMapImage?: string; wbMapPins?: Record<string, unknown> }> } | null;
      const project = stored?.projects?.[NAME];
      return Object.keys(project?.wbMapPins ?? {}).length + (project?.wbMapImage ? 10 : 0);
    }, { timeout: 15000 }).toBe(13);
  } finally {
    await app.close();
  }
});
