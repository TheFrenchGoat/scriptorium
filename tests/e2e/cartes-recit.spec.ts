// Recit sur les cartes : textes stylises, lignes modifiables, notes secretes et temps de voyage.
import { expect, test } from "@playwright/test";
import { cleanWbDrawings, type WbDrawing } from "../../src/shared/wb-draw";
import { addWbNode, dropWbNode, wbCurve, wbGrab, moveWbNode, wbLinePath, wbMiddles, wbSimplify } from "../../src/shared/wb-path";
import { cleanWbMapScales, wbTransportsOf, type WbMapScale } from "../../src/shared/wb-travel";
import { launchApp, readConfig } from "./app";
import { novelConfigChapters, openProject } from "./projet";

const NAME = "Recit carte";
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

test("recit: relecture des nouveautes", () => {
  const main = {
    strokes: [], stamps: [],
    texts: [{ x: 0.5, y: 0.5, w: 0.03, s: "Mer", r: 1, a: 20, c: 3, f: 2, b: -40, g: true }],
    paths: [{ k: "border", c: 2, w: 0.004, p: [0.1, 0.1, 0.5, 0.5], s: true, n: "Limes" }],
    notes: [{ id: "n1", x: 0.2, y: 0.3, t: "Trahison", s: "Le roi ment.", i: "item_a" }]
  };
  expect(cleanWbDrawings({ main }, [])).toEqual({ main });
  const bad = cleanWbDrawings({ main: {
    strokes: [], stamps: [],
    texts: [{ x: 0.5, y: 0.5, w: 0.03, s: "Mer", r: 9, c: 40, f: 40, b: 900, g: "oui" }],
    paths: [{ k: "autre", c: 0, w: 0.004, p: [0.1, 0.1, 0.5, 0.5] }, { k: "line", c: 99, w: 0.004, p: [0.1, 0.1, 0.5, 0.5] }, { k: "line", c: 0, w: 0.004, p: [0.1, 0.1] }],
    notes: [{ id: "n1", x: 4, y: 0.3 }, { id: "n2", x: 0.2, y: 0.3, t: 5 }, { id: "n2", x: 0.4, y: 0.3 }]
  } }, [])?.main;
  expect(bad).toEqual({
    strokes: [], stamps: [],
    texts: [{ x: 0.5, y: 0.5, w: 0.03, s: "Mer" }],
    paths: [{ k: "line", c: 0, w: 0.004, p: [0.1, 0.1, 0.5, 0.5] }],
    notes: [{ id: "n2", x: 0.2, y: 0.3 }]
  });
  const scales = cleanWbMapScales({ main: { km: 100, ratio: 1, speeds: { foot: 3, horse: -2, autre: 5 } } });
  expect(scales).toEqual({ main: { km: 100, ratio: 1, speeds: { foot: 3 } } });
  const speed = (id: string): number | undefined => wbTransportsOf(scales?.main).find((entry) => entry.id === id)?.speed;
  expect([speed("foot"), speed("horse")]).toEqual([3, 8]);
});

test("recit: points d une ligne", () => {
  expect(wbSimplify([0.1, 0.1, 0.2, 0.2, 0.3, 0.3, 0.5, 0.1], 1, 0.003)).toEqual([0.1, 0.1, 0.3, 0.3, 0.5, 0.1]);
  const p = [0.1, 0.1, 0.3, 0.3, 0.5, 0.1];
  expect(moveWbNode(p, 1, 0.4, 2)).toEqual([0.1, 0.1, 0.4, 1, 0.5, 0.1]);
  expect(addWbNode(p, 0, 0.2, 0.2)).toEqual([0.1, 0.1, 0.2, 0.2, 0.3, 0.3, 0.5, 0.1]);
  expect(dropWbNode({ p, closed: false, min: 2 }, 1)).toEqual([0.1, 0.1, 0.5, 0.1]);
  expect(dropWbNode({ p, closed: true, min: 3 }, 1)).toBeNull();
  expect(wbMiddles({ p, closed: false, min: 2 })).toHaveLength(2);
  expect(wbMiddles({ p, closed: true, min: 3 })).toHaveLength(3);
  // Le milieu propose est sur la courbe affichee, et le point le plus proche gagne.
  const nodes = { p, closed: false, min: 2, curve: true as const };
  const middle = wbMiddles(nodes)[0] ?? { x: 0, y: 0 };
  expect(wbGrab(nodes, middle.x, middle.y, 1, 0.014)).toEqual({ node: 0, insert: true });
  expect(wbGrab(nodes, 0.31, 0.3, 1, 0.014)).toEqual({ node: 1, insert: false });
  expect(wbGrab(nodes, 0.4, 0.4, 1, 0.014)).toBeNull();
  expect(wbCurve(p, false)).toHaveLength(34);
  expect(wbLinePath(p, 1000, true)).toBe("M100 100 L300 300 L500 100");
  expect(wbLinePath(p, 1000, false)).toMatch(/^M100 100 C.* 300 300 C.* 500 100$/);
});

test("recit: texte, ligne, points, voyage et note", async () => {
  const app = await launchApp(novelConfigChapters(NAME, [["Chapitre 1", ["Debut."]]], { wbFormat: 2, world: {}, wbMapImage: PNG }));
  try {
    const page = app.page;
    const project = (): { wbMapDrawings?: Record<string, WbDrawing>; wbMapScales?: Record<string, WbMapScale> } | undefined => (readConfig(app.dataDir) as { projects?: Record<string, { wbMapDrawings?: Record<string, WbDrawing>; wbMapScales?: Record<string, WbMapScale> }> } | null)?.projects?.[NAME];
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
    const click = async (x: number, y: number): Promise<void> => page.mouse.click(...(await at(x, y)));
    const drag = async (...spots: [number, number][]): Promise<void> => {
      await page.mouse.move(...(await at(...(spots[0] ?? [0, 0]))));
      await page.mouse.down();
      for (const spot of spots.slice(1)) await page.mouse.move(...(await at(...spot)), { steps: 6 });
      await page.mouse.up();
    };

    // Texte colore, d une autre police, courbe et tourne.
    await map.locator("[data-tool=text]").click();
    await map.locator("[data-text-input]").fill("Mer du Nord");
    await map.locator("[data-options] [data-font='2']").click();
    await map.locator("[data-options] [data-ink='3']").click();
    await map.locator("[data-options] [data-range=bend]").fill("40");
    await map.locator("[data-options] [data-turn-step='15']").click();
    await click(0.5, 0.15);
    await expect.poll(() => { const text = stored()?.texts?.[0]; return [text?.f, text?.c, text?.b, text?.a].join(); }, slow).toBe("2,3,40,15");
    await expect(map.locator(".wb-draw-art textPath")).toHaveText("Mer du Nord");
    // Chaque police change vraiment les lettres affichees.
    const family = (): Promise<string> => map.locator(".wb-draw-art .wb-draw-text").first().evaluate((text) => getComputedStyle(text).fontFamily);
    expect(await family()).toContain("Palatino");
    // Le meme reglage, sur le texte deja pose : un seul enregistrement, annulable.
    await map.locator("[data-tool=select]").click();
    await click(0.5, 0.15);
    await map.locator("[data-section=selected] [data-range=bend]").fill("0");
    await map.locator("[data-section=selected] [data-range=bend]").blur();
    await expect(map.locator(".wb-draw-art textPath")).toHaveCount(0);
    const families = new Set<string>();
    for (const font of [0, 1, 2, 3, 4, 5]) {
      await map.locator("[data-section=selected] [data-font='" + String(font) + "']").click();
      families.add(await family());
    }
    expect(families.size).toBe(6);
    await expect.poll(() => stored()?.texts?.[0]?.b, slow).toBeUndefined();

    // Ligne tracee a main levee : seuls les points utiles restent.
    await map.locator("[data-tool=path]").click();
    await map.locator("[data-line=dash]").click();
    await map.locator("[data-options] [data-ink='2']").click();
    await map.locator("[data-choice=bend-straight]").click();
    await map.locator("[data-line-name]").fill("Vieille route");
    await drag([0.2, 0.3], [0.5, 0.6], [0.8, 0.3]);
    await expect.poll(() => { const path = stored()?.paths?.[0]; return [path?.k, path?.c, path?.s, path?.n, path?.p.length].join(); }, slow).toBe("dash,2,true,Vieille route,6");
    await expect(map.locator(".wb-draw-path-name")).toHaveText("Vieille route");

    // Sans changer d outil : la ligne tracee est renommee, recoloree et deformee.
    await expect(map.locator(".wb-draw-node")).toHaveCount(3);
    await map.locator("[data-line-name]").fill("Frontiere du Nord");
    await expect(map.locator(".wb-draw-path-name")).toHaveText("Frontiere du Nord");
    await map.locator("[data-line-name]").press("Enter");
    await expect.poll(() => stored()?.paths?.[0]?.n, slow).toBe("Frontiere du Nord");
    await map.locator("[data-options] [data-ink='4']").click();
    await drag([0.2, 0.3], [0.2, 0.25]);
    await expect.poll(() => [stored()?.paths?.length, stored()?.paths?.[0]?.c, (stored()?.paths?.[0]?.p[1] ?? 1) < 0.27].join(), slow).toBe("1,4,true");
    await drag([0.2, 0.25], [0.2, 0.3]);
    // Un second trace ne reprend ni le nom, ni la place du premier.
    await drag([0.1, 0.9], [0.3, 0.9]);
    await expect.poll(() => [stored()?.paths?.length, stored()?.paths?.[1]?.n, stored()?.paths?.[0]?.n].join(), slow).toBe("2,,Frontiere du Nord");
    await expect(map.locator("[data-line-name]")).toHaveValue("");
    await page.keyboard.press("Delete");
    await expect(map.locator(".wb-draw-path")).toHaveCount(1);
    // Au survol d une ligne : main et surbrillance, seulement la ou un clic la reprend.
    const cursor = (): Promise<string> => map.locator(".wb-map-stage").evaluate((stage) => getComputedStyle(stage).cursor);
    await page.mouse.move(...(await at(0.7, 0.8)));
    await expect.poll(cursor).toBe("crosshair");
    await expect(map.locator(".wb-draw-line-over")).toHaveCount(0);
    await page.mouse.move(...(await at(0.3, 0.4)));
    await expect.poll(cursor).toBe("pointer");
    await expect(map.locator(".wb-draw-line-over")).toHaveCount(1);
    await click(0.3, 0.4);
    await page.mouse.move(...(await at(0.2, 0.3)));
    await expect.poll(cursor).toBe("grab");
    await expect(map.locator("[data-line-name]")).toHaveValue("Frontiere du Nord");
    await map.locator("[data-line-new]").click();
    await expect(map.locator(".wb-draw-node")).toHaveCount(0);

    // Un point se deplace, s ajoute et se retire.
    await map.locator("[data-tool=select]").click();
    await page.mouse.move(...(await at(0.7, 0.8)));
    await expect.poll(cursor).toBe("default");
    await page.mouse.move(...(await at(0.3, 0.4)));
    await expect.poll(cursor).toBe("move");
    await click(0.3, 0.4);
    await expect(map.locator(".wb-draw-node")).toHaveCount(3);
    await expect(map.locator(".wb-draw-middle")).toHaveCount(2);
    await drag([0.5, 0.6], [0.5, 0.7]);
    await expect.poll(() => Math.abs((stored()?.paths?.[0]?.p[3] ?? 0) - 0.7) < 0.01, slow).toBe(true);
    await drag([0.35, 0.5], [0.35, 0.4]);
    await expect(map.locator(".wb-draw-node")).toHaveCount(4);
    await map.locator("[data-drop-node]").click();
    await expect(map.locator(".wb-draw-node")).toHaveCount(3);
    // Suppr retire le point choisi, puis la ligne entiere.
    await click(0.5, 0.7);
    await page.keyboard.press("Delete");
    await expect(map.locator(".wb-draw-node")).toHaveCount(2);
    await expect.poll(() => stored()?.paths?.[0]?.p.length, slow).toBe(4);

    // Longueur de la ligne choisie et vitesse de l auteur.
    await map.locator("[data-scale-km]").fill("100");
    await map.locator("[data-scale-km]").press("Enter");
    const length = map.locator("[data-line-length]");
    await expect(length.locator("strong")).toContainText("60 km");
    await expect(length.locator("[data-travel=foot]")).toContainText("2 jours");
    await map.locator("[data-speeds]").click();
    await map.locator("[data-speed=foot]").fill("12");
    await map.locator("[data-speed=foot]").press("Enter");
    await expect(length.locator("[data-travel=foot]")).toContainText("5 h");
    await expect.poll(() => project()?.wbMapScales?.main?.speeds?.foot, slow).toBe(12);
    await map.locator("[data-speed=foot]").fill("");
    await map.locator("[data-speed=foot]").press("Enter");
    await expect.poll(() => project()?.wbMapScales?.main?.speeds, slow).toBeUndefined();

    // Un trace a main levee deja pose peut etre simplifie pour etre repris.
    await map.locator("[data-tool=road]").click();
    await drag([0.2, 0.85], [0.5, 0.85], [0.8, 0.85]);
    await map.locator("[data-tool=select]").click();
    await click(0.35, 0.85);
    await map.locator(".wb-draw-node, [data-thin]").first().waitFor({ state: "attached" });

    // Note secrete : jamais dans le dessin exporte.
    await map.locator("[data-tool=note]").click();
    await click(0.3, 0.75);
    await map.locator("[data-note-title]").fill("Trahison");
    await map.locator("[data-note-text]").fill("Le roi ment.");
    await map.locator("[data-note-close]").click();
    await expect(map.locator("[data-note-title]")).toHaveCount(0);
    await expect.poll(() => { const note = stored()?.notes?.[0]; return [note?.t, note?.s].join(); }, slow).toBe("Trahison,Le roi ment.");
    expect(await map.locator("svg.wb-draw-art").innerHTML()).not.toContain("Trahison");
    await drag([0.3, 0.75], [0.6, 0.75]);
    await expect.poll(() => Math.abs((stored()?.notes?.[0]?.x ?? 0) - 0.6) < 0.02, slow).toBe(true);
    await map.locator("[data-notes-show]").click();
    await expect(map.locator("[data-note]")).toHaveCount(0);
    await map.locator(".wb-map-note-list button").click();
    await expect(map.locator("[data-note-title]")).toHaveValue("Trahison");
    await map.locator("[data-note-remove]").click();
    await expect(map.locator("[data-note]")).toHaveCount(0);
    await expect.poll(() => stored()?.notes, slow).toBeUndefined();
  } finally {
    await app.close();
  }
});
