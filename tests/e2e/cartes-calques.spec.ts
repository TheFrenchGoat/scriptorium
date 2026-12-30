// Calques des cartes : liste libre, ordre, calque en cours, opacite et relecture.
import { expect, test } from "@playwright/test";
import { WB_BASE_LAYERS, cleanWbDrawings, type WbDrawing } from "../../src/shared/wb-draw";
import { wbHitAt } from "../../src/shared/wb-draw-edit";
import { addWbLayer, changeWbLayer, copyWbLayer, dropWbLayer, fileWb, moveWbLayer, sendWbTo, splitWb, wbLayers } from "../../src/shared/wb-layers";
import { launchApp, readConfig } from "./app";
import { novelConfigChapters, openProject } from "./projet";

const NAME = "Calques carte";
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const base = (): WbDrawing => ({
  strokes: [{ t: "road", w: 0.05, p: [0.1, 0.5, 0.9, 0.5] }],
  stamps: [{ k: "house", x: 0.5, y: 0.5, w: 0.1 }],
  zones: [{ p: [0, 0, 1, 0, 1, 1, 0, 1], c: 1 }]
});

test("calques: rangement, ordre, copie, suppression et relecture", () => {
  const start = base();
  expect(wbLayers(start).map((layer) => layer.id)).toEqual([...WB_BASE_LAYERS]);
  // Sans reglage, rien n est ajoute aux anciennes cartes.
  expect(cleanWbDrawings({ main: start }, [])).toEqual({ main: start });

  const added = addWbLayer(start, "Villes", "stamps");
  if (!added) throw new Error("calque absent");
  expect(wbLayers(added.drawing).map((layer) => layer.id).slice(2, 5)).toEqual(["texts", added.id, "stamps"]);
  const more = fileWb(added.drawing, { ...added.drawing, stamps: added.drawing.stamps.concat({ k: "tree", x: 0.2, y: 0.2, w: 0.1 }) }, added.id);
  expect(more.stamps.map((stamp) => stamp.l)).toEqual([undefined, added.id]);
  expect(splitWb(more)[added.id]?.index.stamps).toEqual([1]);
  expect(cleanWbDrawings({ main: more }, [])).toEqual({ main: more });
  // Un calque inconnu est ignore, sans perdre l element.
  expect(cleanWbDrawings({ main: { ...start, stamps: [{ ...start.stamps[0], l: "perdu" }] } }, [])).toEqual({ main: start });

  const faded = changeWbLayer(more, added.id, { o: 40 });
  const copy = copyWbLayer(faded, added.id, "Copie");
  expect(copy?.drawing.stamps).toHaveLength(3);
  expect(copy?.drawing.layers?.find((layer) => layer.id === copy.id)?.o).toBe(40);
  expect(dropWbLayer(more, added.id)?.stamps).toEqual(start.stamps);
  expect(dropWbLayer(more, "pins")).toBeNull();
  expect(sendWbTo(more, [{ kind: "stamps", index: 0 }], "texts").stamps[0]?.l).toBe("texts");
  // Rien ne passe au-dessus des fiches.
  expect(wbLayers(moveWbLayer(more, "floors", "pins", false)).map((layer) => layer.id).slice(0, 2)).toEqual(["pins", "floors"]);

  // Une route reste accessible dans un territoire ; un calque ferme est ignore.
  expect(wbHitAt(start, 0.2, 0.5, 1)?.kind).toBe("strokes");
  expect(wbHitAt(start, 0.2, 0.1, 1)?.kind).toBe("zones");
  expect(wbHitAt(start, 0.5, 0.5, 1)?.kind).toBe("stamps");
  expect(wbHitAt(changeWbLayer(start, "stamps", { k: true }), 0.5, 0.5, 1)?.kind).toBe("strokes");
});

test("calques: panneau complet", async () => {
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
    const order = (): Promise<string[]> => panel.locator("[data-layer]").evaluateAll((rows) => rows.map((row) => (row as HTMLElement).dataset.layer ?? ""));
    expect(await order()).toEqual(["pins", "texts", "stamps", "zones", "terrain"]);

    // Nouveau calque : le nom est demande tout de suite, puis tout va dessus.
    await panel.locator("[data-layer-add]").click();
    await panel.locator("[data-layer-name]").fill("Villes");
    await page.keyboard.press("Enter");
    const mine = panel.locator(".wb-map-layer.is-picked");
    await expect(mine.locator("[data-layer-pick]")).toHaveText("Villes");
    const id = (await mine.getAttribute("data-layer")) ?? "";
    await map.locator("[data-tool=house]").click();
    await page.mouse.click(...(await at(0.3, 0.3)));
    await expect.poll(() => stored()?.stamps[0]?.l, { timeout: 15000 }).toBe(id);
    await expect(map.locator("[data-art-layer='" + id + "'] .wb-draw-stamp")).toHaveCount(1);

    // Opacite au clavier.
    await panel.locator("[data-layer-opacity]").focus();
    await page.keyboard.press("ArrowLeft");
    await expect(map.locator("[data-art-layer='" + id + "']")).toHaveAttribute("opacity", "0.95");
    await expect.poll(() => stored()?.layers?.find((layer) => layer.id === id)?.o, { timeout: 15000 }).toBe(95);

    // Retour au rangement automatique.
    await panel.locator("[data-layer-auto]").click();
    await page.mouse.click(...(await at(0.6, 0.6)));
    await expect(map.locator("[data-art-layer=stamps] .wb-draw-stamp")).toHaveCount(1);

    // Ordre a la souris : le calque passe sous les terrains.
    const grip = await panel.locator("[data-layer='" + id + "'] .wb-map-layer-grip").boundingBox();
    const goal = await panel.locator("[data-layer=terrain]").boundingBox();
    if (!grip || !goal) throw new Error("lignes absentes");
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
    await page.mouse.down();
    await page.mouse.move(goal.x + 60, goal.y + goal.height - 4, { steps: 8 });
    await page.mouse.up();
    expect(await order()).toEqual(["pins", "texts", "stamps", "zones", "terrain", id]);
    expect(await map.locator("[data-art-layer]").evaluateAll((list) => list.map((entry) => entry.getAttribute("data-art-layer")))).toEqual([id, "stamps"]);

    // Changer un element de calque.
    await map.locator("[data-tool=select]").click();
    await page.mouse.click(...(await at(0.6, 0.6)));
    await map.locator("#wbMapToLayer").click();
    await page.getByRole("option", { name: "Villes" }).click();
    await expect(map.locator("[data-art-layer='" + id + "'] .wb-draw-stamp")).toHaveCount(2);

    // Suppression confirmee, puis annulee.
    await panel.locator("[data-layer='" + id + "'] [data-layer-pick]").click();
    await panel.locator("[data-layer-do=delete]").click();
    await page.getByRole("button", { name: "Confirmer", exact: true }).click();
    await expect(map.locator(".wb-draw-stamp")).toHaveCount(0);
    await page.keyboard.press("Control+z");
    await expect(map.locator(".wb-draw-stamp")).toHaveCount(2);

    // Le panneau se replie.
    await panel.locator("[data-layers-close]").click();
    await expect(map.locator(".wb-map-layers")).toHaveCount(0);
    await map.locator("[data-layers-open]").click();
    await expect(map.locator(".wb-map-layers")).toHaveCount(1);
  } finally {
    await app.close();
  }
});
