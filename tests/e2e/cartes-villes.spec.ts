// Villes, images de l auteur et tailles d export.
import { expect, test } from "@playwright/test";
import { cleanWbDrawings, cleanWbOwnStamps, type WbDrawing, type WbOwnStamp } from "../../src/shared/wb-draw";
import { moveWbNode } from "../../src/shared/wb-path";
import { wbGates, wbHouses, wbRoads } from "../../src/shared/wb-town";
import { launchApp, readConfig } from "./app";
import { novelConfigChapters, openProject } from "./projet";

const NAME = "Ville carte";
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const SQUARE = [0.2, 0.2, 0.6, 0.2, 0.6, 0.6, 0.2, 0.6];

test("villes: relecture", () => {
  const main = {
    strokes: [],
    stamps: [{ k: "own", i: "img1", x: 0.5, y: 0.5, w: 0.05 }],
    paths: [{ k: "street", c: 0, w: 0.013, p: [0.1, 0.1, 0.5, 0.5] }, { k: "wall", c: 0, w: 0.009, p: [0.1, 0.1, 0.5, 0.5], s: true }],
    towns: [{ p: SQUARE, k: 1, d: 3, w: 0.012 }]
  };
  expect(cleanWbDrawings({ main }, [])).toEqual({ main });
  const bad = cleanWbDrawings({ main: { strokes: [], stamps: [{ k: "own", x: 0.5, y: 0.5, w: 0.05 }], towns: [{ p: SQUARE, k: 8, d: 0, w: 0.012 }, { p: [0.1, 0.1], k: 0, d: 1, w: 0.01 }] } }, [])?.main;
  expect(bad).toEqual({ strokes: [], stamps: [], towns: [{ p: SQUARE, k: 0, d: 2, w: 0.012 }] });
  const image = { id: "img1", n: "Dragon", d: PNG, r: 1.5 };
  expect(cleanWbOwnStamps([image, image, { id: "a b", d: PNG }, { id: "x", d: "javascript:1" }])).toEqual([image]);
  expect(cleanWbOwnStamps([])).toBeUndefined();
});

test("villes: maisons hors des rues, densite et portes", () => {
  const street = { k: "street" as const, c: 0, w: 0.013, p: [0.1, 0.4, 0.7, 0.4], s: true as const };
  const drawing: WbDrawing = { strokes: [], stamps: [], paths: [street] };
  const roads = wbRoads(drawing, 1000);
  const count = (d: 1 | 2 | 3): number => wbHouses({ p: SQUARE, k: 0, d, w: 0.012 }, roads, 1000).length;
  expect(count(1)).toBeGreaterThan(100);
  expect(count(2)).toBeGreaterThan(count(1));
  expect(count(3)).toBeGreaterThan(count(2));
  const town = { p: SQUARE, k: 0 as const, d: 2 as const, w: 0.012 };
  const houses = wbHouses(town, roads, 1000);
  for (const house of houses) {
    expect(house.x > 200 && house.x < 600 && house.y > 200 && house.y < 600).toBe(true);
    expect(Math.abs(house.y - 400)).toBeGreaterThan(6.5);
  }
  // Meme quartier, memes maisons.
  expect(wbHouses({ ...town }, roads, 1000)).toEqual(houses);
  // Une tres grande ville reste bornee.
  expect(wbHouses({ p: [0, 0, 1, 0, 1, 1, 0, 1], k: 0, d: 3, w: 0.005 }, [], 1000).length).toBeLessThanOrEqual(1400);

  const wall = { k: "wall" as const, c: 0, w: 0.009, p: [0.3, 0.2, 0.5, 0.2, 0.5, 0.6, 0.3, 0.6, 0.3, 0.2], s: true as const };
  const gates = wbGates(wall, roads, 1000);
  expect(gates.map((gate) => Math.round(gate.x)).sort()).toEqual([300, 500]);
  // Le depart et l arrivee d un rempart ferme bougent ensemble.
  const moved = moveWbNode(wall.p, 0, 0.25, 0.15);
  expect([...moved.slice(0, 2), ...moved.slice(-2)]).toEqual([0.25, 0.15, 0.25, 0.15]);
});

test("villes: rue, rempart, quartier, images et export", async () => {
  const app = await launchApp(novelConfigChapters(NAME, [["Chapitre 1", ["Debut."]]], { wbFormat: 2, world: {}, wbMapImage: PNG }));
  try {
    const page = app.page;
    type Stored = { wbMapDrawings?: Record<string, WbDrawing>; wbMapStamps?: WbOwnStamp[] };
    const project = (): Stored | undefined => (readConfig(app.dataDir) as { projects?: Record<string, Stored> } | null)?.projects?.[NAME];
    const stored = (): WbDrawing | undefined => project()?.wbMapDrawings?.main;
    const slow = { timeout: 15000 };
    await openProject(page, NAME);
    await page.locator("#btnWbWorkspace").click();
    await page.locator("#wb-ws-tab-map").click();
    const map = page.locator(".wb-map");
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

    // Rempart ferme, puis rue qui le traverse : deux portes.
    await map.locator("[data-tool=city-wall]").click();
    await expect(map.locator("[data-tool=path]")).toHaveAttribute("aria-pressed", "false");
    await drag([0.3, 0.2], [0.7, 0.2], [0.7, 0.8], [0.3, 0.8], [0.3, 0.21]);
    await expect.poll(() => { const p = stored()?.paths?.[0]?.p ?? []; return [stored()?.paths?.[0]?.k, p.length, p[0] === p[p.length - 2]].join(); }, slow).toBe("wall,10,true");
    await expect(map.locator(".wb-draw-tower")).toHaveCount(4);
    await map.locator("[data-tool=street]").click();
    await map.locator("[data-line-name]").fill("Grand-rue");
    await drag([0.1, 0.5], [0.9, 0.5]);
    await expect(map.locator(".wb-draw-gate")).toHaveCount(2);
    await expect.poll(() => [stored()?.paths?.[1]?.k, stored()?.paths?.[1]?.n].join(), slow).toBe("street,Grand-rue");

    // Quartier rempli ; densite et genre changent celui qui vient d etre trace.
    await map.locator("[data-tool=town]").click();
    await drag([0.33, 0.25], [0.67, 0.25], [0.67, 0.75], [0.33, 0.75]);
    const town = map.locator(".wb-draw-town");
    await expect(town).toHaveCount(1);
    const houses = async (): Promise<number> => Number(await town.getAttribute("data-houses"));
    const normal = await houses();
    expect(normal).toBeGreaterThan(50);
    await map.locator("[data-choice=dense-3]").click();
    await expect.poll(houses).toBeGreaterThan(normal);
    await map.locator("[data-choice=town-1]").click();
    await expect.poll(() => [stored()?.towns?.length, stored()?.towns?.[0]?.k, stored()?.towns?.[0]?.d].join(), slow).toBe("1,1,3");
    await page.keyboard.press("Delete");
    await expect(town).toHaveCount(0);
    await page.keyboard.press("Control+z");
    await expect(town).toHaveCount(1);

    // Image de l auteur : ajoutee, posee, enregistree, puis retiree partout.
    await map.locator("[data-own-file]").setInputFiles({ name: "Dragon rouge.png", mimeType: "image/png", buffer: Buffer.from(PNG.split(",")[1] ?? "", "base64") });
    await map.locator("[data-own] .wb-map-tile").click();
    await page.mouse.click(...(await at(0.85, 0.2)));
    await page.mouse.click(...(await at(0.85, 0.7)));
    await expect(map.locator(".wb-draw-stamp use")).toHaveCount(2);
    await expect.poll(() => { const image = project()?.wbMapStamps?.[0]; return [image?.n, stored()?.stamps.length, stored()?.stamps.every((stamp) => stamp.i === image?.id)].join(); }, slow).toBe("Dragon rouge,2,true");

    // Export : chaque taille et chaque format donnent bien l image annoncee.
    await page.evaluate(() => {
      HTMLAnchorElement.prototype.click = function () {
 const image = new Image();
 image.onload = () => { (window as unknown as { exported?: string }).exported = [this.download, image.naturalWidth, image.naturalHeight].join("|"); };
 image.src = this.href;
      };
    });
    for (const [size, format, name] of [["3508", "png", "Carte principale.png"], ["7016", "jpeg", "Carte principale.jpg"]] as const) {
      await map.locator(".wb-map-export").click();
      await map.locator("[data-export-size='" + size + "']").click();
      await map.locator("[data-export-format=" + format + "]").click();
      await map.locator("[data-export-go]").click();
      await expect.poll(() => page.evaluate(() => (window as unknown as { exported?: string }).exported ?? ""), { timeout: 60000 }).toBe([name, size, size].join("|"));
      await expect(map.locator(".wb-map-export-menu")).toHaveCount(0);
    }

    await map.locator("[data-own]").hover();
    await map.locator("[data-own-remove]").click();
    await page.getByRole("button", { name: "Confirmer", exact: true }).click();
    await expect(map.locator(".wb-draw-stamp")).toHaveCount(0);
    await expect.poll(() => [project()?.wbMapStamps?.length, stored()?.stamps.length].join(), slow).toBe(",0");
  } finally {
    await app.close();
  }
});
