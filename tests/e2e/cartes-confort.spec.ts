// Confort des cartes : navigation, calques, rotation libre, miroir et selection multiple.
import { expect, test } from "@playwright/test";
import { cleanWbDrawings, type WbDrawing } from "../../src/shared/wb-draw";
import { duplicateWb, makeWbSpin, moveWb, openWbDrawing, removeWb, scaleWb, toggleWbLayer, wbAngle, wbSelsIn } from "../../src/shared/wb-draw-edit";
import { launchApp, readConfig } from "./app";
import { novelConfigChapters, openProject } from "./projet";

const NAME = "Confort carte";
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const base = (): WbDrawing => ({
  strokes: [{ t: "road", w: 0.05, p: [0.1, 0.1, 0.3, 0.3] }],
  stamps: [{ k: "house", x: 0.2, y: 0.2, w: 0.05, r: 0 }, { k: "tree", x: 0.4, y: 0.4, w: 0.05, r: 1, a: 30, m: true }]
});

test("confort: relecture, groupe garde en forme et calques", () => {
  const full = { main: { ...base(), hidden: ["texts"], locked: ["terrain"] } };
  expect(cleanWbDrawings(full, [])).toEqual({ main: { ...full.main, stamps: [{ k: "house", x: 0.2, y: 0.2, w: 0.05 }, full.main.stamps[1]] } });
  expect(cleanWbDrawings({ main: { ...base(), hidden: ["faux"], locked: 3 } }, [])?.main.hidden).toBeUndefined();
  expect(cleanWbDrawings({ main: { strokes: [], stamps: [{ k: "tree", x: 0.4, y: 0.4, w: 0.05, a: 200 }] } }, [])?.main.stamps[0]?.a).toBeUndefined();

  const both = [{ kind: "stamps" as const, index: 0 }, { kind: "stamps" as const, index: 1 }];
  // Pousse contre le bord : l ecart entre les deux elements reste le meme.
  const moved = moveWb(base(), both, 0.9, 0).stamps;
  expect(moved.map((s) => s.x)).toEqual([0.8, 1]);
  expect(scaleWb(base(), both, 2).stamps.map((s) => [s.x, s.w])).toEqual([[0.1, 0.1], [0.5, 0.1]]);
  expect(removeWb(base(), both).stamps).toEqual([]);
  const copy = duplicateWb(base(), both, 1);
  expect(copy?.drawing.stamps).toHaveLength(4);
  expect(copy?.sels.map((s) => s.index)).toEqual([2, 3]);
  expect(wbSelsIn(base(), { x: 0.3, y: 0.3, w: 0.2, h: 0.2 }, 1)).toEqual([{ kind: "stamps", index: 1 }]);
  expect(wbAngle(makeWbSpin(-15, false))).toBe(345);

  const locked = toggleWbLayer(base(), "locked", "stamps");
  expect(openWbDrawing(locked).stamps).toEqual([]);
  expect(toggleWbLayer(locked, "locked", "stamps").locked).toBeUndefined();
});

test("confort: selection multiple, rotation, miroir, calques et navigation", async () => {
  const app = await launchApp(novelConfigChapters(NAME, [["Chapitre 1", ["Debut."]]], { wbFormat: 2, world: {}, wbMapImage: PNG }));
  try {
    const page = app.page;
    const stored = (): WbDrawing | undefined => (readConfig(app.dataDir) as { projects?: Record<string, { wbMapDrawings?: Record<string, WbDrawing> }> } | null)?.projects?.[NAME]?.wbMapDrawings?.main;
    await openProject(page, NAME);
    await page.locator("#btnWbWorkspace").click();
    await page.locator("#wb-ws-tab-map").click();
    const map = page.locator(".wb-map");
    const at = async (x: number, y: number): Promise<[number, number]> => {
      const box = await map.locator(".wb-map-stage").boundingBox();
      if (!box) throw new Error("carte absente");
      return [box.x + box.width * x, box.y + box.height * y];
    };
    const drag = async (a: [number, number], b: [number, number]): Promise<void> => {
      await page.mouse.move(...(await at(...a)));
      await page.mouse.down();
      await page.mouse.move(...(await at(...b)), { steps: 6 });
      await page.mouse.up();
    };
    await map.locator("[data-tool=house]").click();
    await page.mouse.click(...(await at(0.3, 0.3)));
    await page.mouse.click(...(await at(0.5, 0.5)));
    await expect(map.locator(".wb-draw-stamp")).toHaveCount(2);

    // Cadre tire depuis le vide, puis deplacement du groupe.
    await map.locator("[data-tool=select]").click();
    await drag([0.15, 0.15], [0.7, 0.7]);
    await expect(map.locator(".wb-draw-selection")).toHaveCount(2);
    await drag([0.3, 0.3], [0.4, 0.3]);
    await expect.poll(() => stored()?.stamps.map((s) => Math.round(s.x * 10)).join(), { timeout: 15000 }).toBe("4,6");
    await page.keyboard.press("Control+z");
    await expect.poll(() => stored()?.stamps.map((s) => Math.round(s.x * 10)).join(), { timeout: 15000 }).toBe("3,5");

    // Un clic garde un seul element ; Maj + clic en ajoute un.
    await page.mouse.click(...(await at(0.3, 0.3)));
    await expect(map.locator(".wb-draw-selection")).toHaveCount(1);
    await map.locator("[data-turn-step='15']").click();
    await map.locator("[data-mirror]").click();
    await expect.poll(() => JSON.stringify([stored()?.stamps[0]?.a, stored()?.stamps[0]?.m]), { timeout: 15000 }).toBe("[15,true]");
    await map.locator("[data-angle]").focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => stored()?.stamps[0]?.a, { timeout: 15000 }).toBe(16);
    await page.keyboard.down("Shift");
    await page.mouse.click(...(await at(0.5, 0.5)));
    await page.keyboard.up("Shift");
    await expect(map.locator(".wb-draw-selection")).toHaveCount(2);

    // Calque verrouille : rien a choisir. Calque masque : rien a voir ni a poser.
    const layer = map.locator("[data-layer=stamps]");
    await layer.locator("[data-layer-lock]").click();
    await expect(map.locator(".wb-draw-selection")).toHaveCount(0);
    await layer.locator("[data-layer-lock]").click();
    await layer.locator("[data-layer-hide]").click();
    await expect(map.locator(".wb-draw-stamp")).toHaveCount(0);
    await map.locator("[data-tool=house]").click();
    await page.mouse.click(...(await at(0.7, 0.3)));
    await layer.locator("[data-layer-hide]").click();
    await expect(map.locator(".wb-draw-stamp")).toHaveCount(2);
    await map.locator("[data-tool=house]").click();

    // Zoom vers la souris : le point vise reste sous elle. Puis glisser la carte.
    // (Tant que la carte est plus petite que la fenetre, elle reste centree.)
    const zoom = async (): Promise<number> => Number.parseInt((await map.locator(".wb-map-fit").textContent()) ?? "0", 10);
    const spot = await at(0.6, 0.6);
    await page.mouse.move(...spot);
    await page.keyboard.down("Control");
    for (let n = 0; n < 14; n += 1) await page.mouse.wheel(0, -100);
    await expect.poll(zoom).toBeGreaterThan(300);
    const big = await map.locator(".wb-map-stage").boundingBox();
    if (!big) throw new Error("carte absente");
    const now = await zoom();
    for (let n = 0; n < 4; n += 1) await page.mouse.wheel(0, -100);
    await expect.poll(zoom).toBeGreaterThan(now + 100);
    await page.keyboard.up("Control");
    const after = await at((spot[0] - big.x) / big.width, (spot[1] - big.y) / big.height);
    expect(Math.abs(after[0] - spot[0])).toBeLessThan(6);
    expect(Math.abs(after[1] - spot[1])).toBeLessThan(6);
    const left = (): Promise<number> => map.locator(".wb-map-scroll").evaluate((box) => box.scrollLeft);
    const before = await left();
    await page.mouse.down();
    await page.mouse.move(spot[0] - 80, spot[1], { steps: 4 });
    await page.mouse.up();
    expect(Math.abs((await left()) - before - 80)).toBeLessThan(3);
    await map.locator(".wb-map-fit").click();
    await expect(map.locator(".wb-map-fit")).toHaveText("100%");

    // Les six couleurs de territoire tiennent dans le volet.
    await map.locator("[data-tool=zone]").click();
    const side = await map.locator(".wb-map-side").boundingBox();
    const last = await map.locator("[data-zone-color='5']").boundingBox();
    expect(side && last && last.x + last.width <= side.x + side.width).toBeTruthy();
    expect(await map.locator(".wb-map-side").evaluate((box) => box.scrollWidth - box.clientWidth)).toBeLessThanOrEqual(0);

    // Une rubrique repliee le reste.
    await map.locator("[data-section=stamps] .wb-map-fold").click();
    await expect(map.locator("[data-tool=house]")).toHaveCount(0);
  } finally {
    await app.close();
  }
});
