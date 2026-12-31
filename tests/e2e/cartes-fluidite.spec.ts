// Fluidite d une tres grande carte : survol, pinceau, deplacement, tampon et zoom.
import { expect, test } from "@playwright/test";
import type { WbDrawing } from "../../src/shared/wb-draw";
import { launchApp } from "./app";
import { novelConfigChapters, openProject } from "./projet";

const NAME = "Grande carte";
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

function bigMap(style?: "parchment"): WbDrawing {
  let seed = 7;
  const random = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const spot = (): number => Math.round((0.03 + random() * 0.94) * 10000) / 10000;
  const walk = (count: number, step: number): number[] => {
    let [x, y] = [spot(), spot()];
    const p: number[] = [];
    for (let n = 0; n < count; n += 1) {
      p.push(Math.round(x * 10000) / 10000, Math.round(y * 10000) / 10000);
      x = Math.min(1, Math.max(0, x + (random() - 0.5) * step));
      y = Math.min(1, Math.max(0, y + (random() - 0.5) * step));
    }
    return p;
  };
  const kinds = ["tree", "mountain", "house", "hill", "castle", "village"] as const;
  const terrains = ["grass", "forest", "sand", "sea", "road", "river"] as const;
  const ring = (cx: number, cy: number, r: number, count: number): number[] => Array.from({ length: count }, (_, n) => [cx + Math.cos((n / count) * Math.PI * 2) * r, cy + Math.sin((n / count) * Math.PI * 2) * r]).flat().map((value) => Math.round(value * 10000) / 10000);
  return {
    ...(style ? { style } : {}),
    lands: [{ p: ring(0.5, 0.5, 0.45, 80), e: 2 }],
    strokes: Array.from({ length: 150 }, (_, n) => ({ t: terrains[n % 6] ?? "grass", w: 0.03, p: walk(60, 0.03) })),
    stamps: Array.from({ length: 1500 }, (_, n) => ({ k: kinds[n % 6] ?? "tree", x: spot(), y: spot(), w: 0.025 })),
    texts: Array.from({ length: 120 }, (_, n) => ({ x: spot(), y: spot(), w: 0.013, s: "Lieu " + String(n) })),
    paths: Array.from({ length: 40 }, () => ({ k: "border" as const, c: 1, w: 0.004, p: walk(12, 0.1) })).concat([]),
    towns: [[0.3, 0.3], [0.7, 0.3], [0.5, 0.7]].map(([x = 0, y = 0]) => ({ p: ring(x, y, 0.1, 12), k: 0 as const, d: 2 as const, w: 0.008 }))
  };
}

for (const style of [undefined, "parchment"] as const) {
  test("fluidite d une tres grande carte " + (style ?? "couleurs"), async () => {
    const app = await launchApp(novelConfigChapters(NAME, [["Chapitre 1", ["Debut."]]], { wbFormat: 2, world: {}, wbMapImage: PNG, wbMapDrawings: { main: bigMap(style) } }));
    try {
      const page = app.page;
      await openProject(page, NAME);
      await page.locator("#btnWbWorkspace").click();
      const start = Date.now();
      await page.locator("#wb-ws-tab-map").click();
      const map = page.locator(".wb-map");
      await expect(map.locator(".wb-draw-stamp")).toHaveCount(1500);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      const report: Record<string, number> = { ouverture: Date.now() - start };
      const box = await map.locator(".wb-map-stage").boundingBox();
      if (!box) throw new Error("carte absente");
      const at = (x: number, y: number): [number, number] => [box.x + box.width * x, box.y + box.height * y];
      // Duree mediane d un mouvement, image affichee comprise.
      const moves = async (name: string, from: [number, number], to: [number, number], count = 24): Promise<void> => {
        const times: number[] = [];
 for (let n = 1; n <= count; n += 1) {
   const before = await page.evaluate(() => Date.now());
   await page.mouse.move(...at(from[0] + ((to[0] - from[0]) * n) / count, from[1] + ((to[1] - from[1]) * n) / count));
   times.push(await page.evaluate((t) => new Promise<number>((done) => requestAnimationFrame(() => { const port = new MessageChannel(); port.port1.onmessage = () => done(Date.now() - t); port.port2.postMessage(0); })), before));
 }
        times.sort((a, b) => a - b);
 report[name] = Math.round(times[Math.floor(count / 2)] ?? 0);
 report[name + "Pire"] = Math.round(times[count - 1] ?? 0);
      };
      await map.locator("[data-tool=select]").click();
      await moves("survol", [0.2, 0.2], [0.8, 0.8]);
      await page.mouse.down();
      await page.mouse.up();
      await map.locator("[data-tool=grass]").click();
      await page.mouse.move(...at(0.2, 0.5));
      await page.mouse.down();
      await moves("pinceau", [0.2, 0.5], [0.8, 0.55]);
      await page.mouse.up();
      // Une rue a travers deux quartiers : leurs maisons se replacent pendant le trace.
      await map.locator("[data-tool=street]").click();
      await page.mouse.move(...at(0.15, 0.3));
      await page.mouse.down();
      await moves("rue", [0.15, 0.3], [0.85, 0.32]);
      await page.mouse.up();
      // Du clic a l image visible, dessin par la carte graphique compris.
      await page.evaluate(() => {
        const shown: number[] = [];
        (window as unknown as { shown: number[] }).shown = shown;
        new PerformanceObserver((list) => { for (const entry of list.getEntries()) if (entry.name === "pointerdown") shown.push(entry.duration); }).observe({ type: "event", durationThreshold: 16 } as PerformanceObserverInit);
      });
      const poses = async (name: string): Promise<void> => {
        await page.evaluate(() => { (window as unknown as { shown: number[] }).shown.length = 0; });
        const view = await map.locator(".wb-map-scroll").boundingBox();
 if (!view) return;
 for (let n = 0; n < 9; n += 1) {
   await page.mouse.click(view.x + view.width * (0.3 + n * 0.05), view.y + view.height * 0.45);
   await page.waitForTimeout(250);
 }
        const times = await page.evaluate(() => (window as unknown as { shown: number[] }).shown);
        times.sort((a, b) => a - b);
        report[name] = Math.round(times[Math.floor(times.length / 2)] ?? 0);
        for (let n = 0; n < 9; n += 1) await page.keyboard.press("Control+z");
      };
      await map.locator("[data-tool=castle]").click();
      await poses("pose");
      await map.locator("[data-tool=town]").click();
      await map.locator("[data-tool=castle]").click();
      await page.mouse.click(...at(0.5, 0.93));
      await map.locator("[data-tool=select]").click();
      await page.mouse.move(...at(0.5, 0.93));
      await page.mouse.down();
      await moves("deplacement", [0.5, 0.93], [0.3, 0.1]);
      await page.mouse.up();
      const zoom = Date.now();
      for (let n = 0; n < 4; n += 1) await map.locator("[aria-label='Zoom +']").click();
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      report.zoom4 = Date.now() - zoom;
      await map.locator("[data-tool=castle]").click();
      await poses("poseZoom");
      console.log("carte " + (style ?? "couleurs") + " " + JSON.stringify(report));
      // Seuils larges : ils signalent un vrai recul, pas un ordinateur occupe.
      for (const name of ["survol", "pinceau", "rue", "pose", "deplacement", "poseZoom"]) expect(report[name], name).toBeLessThan(150);
    } finally {
      await app.close();
    }
  });
}
