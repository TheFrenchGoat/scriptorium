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

import { cleanWbDrawings, eraseWbAt } from "../../src/shared/wb-draw";

test("dessin : donnees nettoyees et gomme", () => {
  const good = { strokes: [{ t: "sea", w: 0.05, p: [0.1, 0.5, 0.9, 0.5] }], stamps: [{ k: "tree", x: 0.5, y: 0.5, w: 0.05 }] };
  const cleaned = cleanWbDrawings({ main: { strokes: [...good.strokes, { t: "lave", w: 1, p: [0, 0] }], stamps: good.stamps }, perdue: good }, []);
  expect(cleaned).toEqual({ main: good });
  const drawing = cleaned?.main;
  if (!drawing) throw new Error("dessin absent");
  const first = eraseWbAt(drawing, 0.5, 0.5, 1);
  expect([first?.stamps.length, first?.strokes.length]).toEqual([0, 1]);
  expect(eraseWbAt(drawing, 0.2, 0.5, 1)?.strokes.length).toBe(0);
  expect(eraseWbAt(drawing, 0.2, 0.9, 1)).toBeNull();
});

test("dessin : peindre, poser un tampon, gommer et enregistrer", async () => {
  const app = await launchApp(novelConfigChapters(NAME, [["Chapitre 1", ["Debut."]]], DATA));
  try {
    const page = app.page;
    await openProject(page, NAME);
    await page.locator("#btnWbWorkspace").click();
    await page.locator("#wb-ws-tab-map").click();
    const map = page.locator(".wb-map");
    await map.locator("[data-tool=sea]").click();
    const box = await map.locator(".wb-map-stage").boundingBox();
    if (!box) throw new Error("carte absente");
    await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.75);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.75, { steps: 8 });
    await page.mouse.up();
    await expect(map.locator(".wb-draw-stroke")).toHaveCount(1);
    await map.locator("[data-tool=castle]").click();
    await page.mouse.click(box.x + box.width * 0.7, box.y + box.height * 0.35);
    await expect(map.locator(".wb-draw-stamp")).toHaveCount(1);
    const after = await map.locator(".wb-map-stage").boundingBox();
    if (!after) throw new Error("carte absente");
    await map.locator("[data-tool=eraser]").click();
    await page.mouse.click(after.x + after.width * 0.7, after.y + after.height * 0.35);
    await expect(map.locator(".wb-draw-stamp")).toHaveCount(0);
    await expect.poll(() => {
      const stored = readConfig(app.dataDir) as { projects?: Record<string, { wbMapDrawings?: Record<string, { strokes: unknown[]; stamps: unknown[] }> }> } | null;
      const drawing = stored?.projects?.[NAME]?.wbMapDrawings?.main;
      return [drawing?.strokes.length, drawing?.stamps.length].join();
    }, { timeout: 15000 }).toBe("1,0");
  } finally {
    await app.close();
  }
});

test("dessin : murs et textes nettoyes et gommes", () => {
  const wall = { x1: 0.1, y1: 0.2, x2: 0.9, y2: 0.2, w: 0.008 };
  const text = { x: 0.5, y: 0.6, w: 0.03, s: "Salle" };
  const drawing = cleanWbDrawings({ main: { walls: [wall, { x1: 5 }], texts: [text, { x: 0, y: 0, w: 0.1, s: "  " }] } }, [])?.main;
  expect(drawing).toEqual({ strokes: [], stamps: [], walls: [wall], texts: [text] });
  if (!drawing) throw new Error("dessin absent");
  expect(eraseWbAt(drawing, 0.5, 0.2, 1)?.walls?.length).toBe(0);
  expect(eraseWbAt(drawing, 0.5, 0.6, 1)?.texts?.length).toBe(0);
});

test("dessin : tracer un mur, ecrire un texte et enregistrer", async () => {
  const app = await launchApp(novelConfigChapters(NAME, [["Chapitre 1", ["Debut."]]], DATA));
  try {
    const page = app.page;
    await openProject(page, NAME);
    await page.locator("#btnWbWorkspace").click();
    await page.locator("#wb-ws-tab-map").click();
    const map = page.locator(".wb-map");
    await map.locator("[data-tool=wall]").click();
    const box = await map.locator(".wb-map-stage").boundingBox();
    if (!box) throw new Error("carte absente");
    await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.6);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.605, { steps: 8 });
    await page.mouse.up();
    await expect(map.locator(".wb-draw-wall")).toHaveCount(1);
    await map.locator("[data-tool=text]").click();
    await map.locator("[data-text-input]").fill("Le Nord");
    const after = await map.locator(".wb-map-stage").boundingBox();
    if (!after) throw new Error("carte absente");
    await page.mouse.click(after.x + after.width * 0.6, after.y + after.height * 0.8);
    await expect(map.locator(".wb-draw-text")).toHaveText("Le Nord");
    await expect.poll(() => {
      const stored = readConfig(app.dataDir) as { projects?: Record<string, { wbMapDrawings?: Record<string, { walls?: { y1: number; y2: number }[]; texts?: { s: string }[] }> }> } | null;
      const drawing = stored?.projects?.[NAME]?.wbMapDrawings?.main;
      const wall = drawing?.walls?.[0];
      return [wall ? wall.y1 === wall.y2 : false, drawing?.texts?.[0]?.s].join();
    }, { timeout: 15000 }).toBe("true,Le Nord");
  } finally {
    await app.close();
  }
});
