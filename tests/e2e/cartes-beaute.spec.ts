// Beaute des cartes : cotes naturelles, pinceau doux, masques, variantes, semis et nouveaux tampons.
import { expect, test } from "@playwright/test";
import { WB_STAMPS, WB_VARIANTS, cleanWbDrawings, type WbDrawing } from "../../src/shared/wb-draw";
import { wbCoast, wbRings, wbSow } from "../../src/shared/wb-map-look";
import { launchApp, readConfig } from "./app";
import { novelConfigChapters, openProject } from "./projet";

const NAME = "Beaute carte";
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

test("beaute: cotes, bords fondus et semis", () => {
  const square = [0.2, 0.2, 0.6, 0.2, 0.6, 0.6, 0.2, 0.6];
  const coast = wbCoast(square, 1000, 1);
  expect(coast.length).toBeGreaterThan(80);
  expect(wbCoast(square, 1000, 1)).toEqual(coast);
  // Deplacer le continent garde la forme de sa cote.
  const moved = wbCoast(square.map((value) => value + 0.1), 1000, 1);
  expect(moved).toHaveLength(coast.length);
  coast.forEach((point, n) => {
    const [x = 0, y = 0] = point.split(",").map(Number);
    const [mx = 0, my = 0] = (moved[n] ?? "").split(",").map(Number);
    expect(Math.abs(mx - x - 100) + Math.abs(my - y - 100)).toBeLessThan(0.5);
  });

  expect(wbRings(50, 0)).toEqual([{ w: 50, a: 1 }]);
  const rings = wbRings(50, 100);
  expect(rings[rings.length - 1]?.a).toBe(1);
  for (const ring of rings) expect(ring.a > 0 && ring.a <= 1 && ring.w > 0).toBeTruthy();

  const options = { ratio: 1.6, radius: 0.1, gap: 0.04, size: 0.05, variants: 4 };
  const short = wbSow([0.2, 0.5, 0.4, 0.5], options);
  const long = wbSow([0.2, 0.5, 0.4, 0.5, 0.8, 0.5], options);
  expect(short.length).toBeGreaterThan(5);
  expect(long.length).toBeGreaterThan(short.length);
  // Allonger le geste ne deplace pas ce qui est deja seme.
  for (const seed of short) expect(long).toContainEqual(seed);
  long.forEach((a, n) => long.slice(n + 1).forEach((b) => expect(Math.hypot(a.x - b.x, (a.y - b.y) / 1.6)).toBeGreaterThan(0.039)));
  expect(new Set(long.map((seed) => seed.v)).size).toBeGreaterThan(1);
});

test("beaute: relecture des nouveautes", () => {
  const p = [0.1, 0.1, 0.5, 0.1, 0.5, 0.5];
  const main = { strokes: [{ t: "grass", w: 0.05, p, f: 60, o: 40 }], stamps: [{ k: "volcano", x: 0.5, y: 0.5, w: 0.05 }, { k: "tree", x: 0.5, y: 0.5, w: 0.05, v: 3 }], lands: [{ p, e: 2 }], layers: [{ id: "pins" }, { id: "terrain", m: [{ w: 0.05, p, f: 20, s: true }], x: true }] };
  expect(cleanWbDrawings({ main }, [])).toEqual({ main });
  const bad = cleanWbDrawings({ main: { strokes: [{ t: "grass", w: 0.05, p, f: 900, o: "x" }], stamps: [{ k: "tree", x: 0.5, y: 0.5, w: 0.05, v: 9 }], lands: [{ p, e: 7 }] } }, [])?.main;
  expect(bad).toEqual({ strokes: [{ t: "grass", w: 0.05, p }], stamps: [{ k: "tree", x: 0.5, y: 0.5, w: 0.05 }], lands: [{ p }] });
});

test("beaute: panneau stable, semis, masque, cote et tous les dessins", async () => {
  const app = await launchApp(novelConfigChapters(NAME, [["Chapitre 1", ["Debut."]]], { wbFormat: 2, world: {}, wbMapImage: PNG }));
  try {
    const page = app.page;
    const stored = (): WbDrawing | undefined => (readConfig(app.dataDir) as { projects?: Record<string, { wbMapDrawings?: Record<string, WbDrawing> }> } | null)?.projects?.[NAME]?.wbMapDrawings?.main;
    await openProject(page, NAME);
    await page.locator("#btnWbWorkspace").click();
    await page.locator("#wb-ws-tab-map").click();
    const map = page.locator(".wb-map");
    const panel = map.locator(".wb-map-layers-panel");
    const at = async (x: number, y: number): Promise<[number, number]> => {
      const box = await map.locator(".wb-map-stage").boundingBox();
      if (!box) throw new Error("carte absente");
      return [box.x + box.width * x, box.y + box.height * y];
    };
    const drag = async (...spots: [number, number][]): Promise<void> => {
      await page.mouse.move(...(await at(...(spots[0] ?? [0, 0]))));
      await page.mouse.down();
      for (const spot of spots.slice(1)) await page.mouse.move(...(await at(...spot)), { steps: 6 });
      await page.mouse.up();
    };

    // Le panneau des calques garde la meme largeur, quel que soit le calque choisi.
    const width = async (): Promise<number> => (await panel.boundingBox())?.width ?? 0;
    const before = await width();
    await panel.locator("[data-layer=terrain] [data-layer-pick]").click();
    expect(await width()).toBe(before);
    expect(await panel.evaluate((box) => box.scrollWidth - box.clientWidth)).toBeLessThanOrEqual(0);

    // Continent a la cote naturelle, puis decoupee.
    await map.locator("[data-tool=land]").click();
    await drag([0.2, 0.2], [0.8, 0.2], [0.8, 0.8], [0.2, 0.8]);
    await expect.poll(() => stored()?.lands?.[0]?.e, { timeout: 15000 }).toBe(1);
    await expect(map.locator(".wb-map-shore").first()).toBeAttached();
    await map.locator("[data-tool=select]").click();
    await page.mouse.click(...(await at(0.5, 0.5)));
    await map.locator("[data-choice=coast-2]").click();
    await expect.poll(() => stored()?.lands?.[0]?.e, { timeout: 15000 }).toBe(2);

    // Pinceau doux et transparent.
    await map.locator("[data-tool=grass]").click();
    await map.locator("[data-range=soft]").fill("60");
    await map.locator("[data-range=flow]").fill("50");
    await drag([0.3, 0.4], [0.6, 0.4]);
    await expect.poll(() => [stored()?.strokes[0]?.f, stored()?.strokes[0]?.o].join(), { timeout: 15000 }).toBe("60,50");
    await expect(map.locator(".wb-draw-stroke")).toHaveCount(1);

    // Masque sur le calque en cours : actif, suspendu, vide.
    await panel.locator("[data-layer-do=mask]").click();
    await drag([0.3, 0.6], [0.5, 0.6]);
    await expect(map.locator("[data-art-layer=terrain]")).toHaveAttribute("mask", /wb-mask/);
    await expect.poll(() => stored()?.layers?.find((layer) => layer.id === "terrain")?.m?.length, { timeout: 15000 }).toBe(1);
    await panel.locator("[data-mask-on]").click();
    await expect(map.locator("[data-art-layer=terrain]")).not.toHaveAttribute("mask", /.*/);
    await panel.locator("[data-mask-clear]").click();
    await expect(panel.locator("[data-mask-on]")).toHaveCount(0);

    // Foret semee d un geste, annulee d un seul Ctrl+Z.
    await panel.locator("[data-layer-auto]").click();
    await map.locator("[data-tool=tree]").click();
    await map.locator("[data-choice=sow-many]").click();
    await drag([0.25, 0.5], [0.75, 0.5]);
    await expect.poll(() => map.locator(".wb-draw-stamp").count()).toBeGreaterThan(8);
    await page.keyboard.press("Control+z");
    await expect(map.locator(".wb-draw-stamp")).toHaveCount(0);

    // Un dessin precis.
    await map.locator("[data-choice=sow-one]").click();
    await map.locator("[data-options] [data-variant='1']").click();
    await page.mouse.click(...(await at(0.5, 0.5)));
    await expect.poll(() => stored()?.stamps[0]?.v, { timeout: 15000 }).toBe(1);

    // Tous les tampons et variantes ont un dessin, dans les trois styles.
    for (const style of ["parchment", "space", "color"]) {
      await map.locator("[data-style=" + style + "]").click();
      const empty = await map.locator(".wb-map-tile .wb-map-thumb").evaluateAll((list) => list.filter((entry) => entry.childElementCount === 0).length);
      expect(empty).toBe(0);
    }
    await expect(map.locator(".wb-map-tile")).toHaveCount(WB_STAMPS.length);
    for (const [kind, count] of Object.entries(WB_VARIANTS)) {
      await map.locator("[data-tool=" + kind + "]").click();
      const shapes = await map.locator("[data-options] [data-variant] .wb-map-thumb").evaluateAll((list) => list.map((entry) => entry.innerHTML));
      expect(new Set(shapes).size).toBe(count);
    }
  } finally {
    await app.close();
  }
});
