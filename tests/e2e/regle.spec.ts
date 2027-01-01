// Regle de la page : aucun numero hors de la bande ni sous le bouton de remise a zero.
import { expect, test } from "@playwright/test";
import { launchApp } from "./app";
import { novelConfig, openProject } from "./projet";

test("Regle : les numeros restent dans la bande, a tous les zooms", async () => {
  test.setTimeout(180000);
  const launched = await launchApp(novelConfig("Projet regle", "Chapitre 1", ["Bonjour."]));
  try {
    const page = launched.page;
    const editor = await openProject(page, "Projet regle");
    const zoom = page.locator("#zoomStatus");

    const check = async (label: string): Promise<void> => {
      // La regle suit la page avec un leger delai.
      await expect.poll(() => page.evaluate(() => {
        const ruler = document.querySelector(".editor-ruler")!.getBoundingClientRect();
        const text = document.querySelector("#editor")!.getBoundingClientRect();
        return Math.abs(ruler.left - text.left) + Math.abs(ruler.width - text.width);
      }), { message: label }).toBeLessThan(3);

      const report = await page.evaluate(() => {
        const ruler = document.querySelector(".editor-ruler")!.getBoundingClientRect();
        const view = document.querySelector(".editor-ruler-viewport")!.getBoundingClientRect();
        const button = document.querySelector(".ruler-reset-button")!.getBoundingClientRect();
        const ticks = Array.from(document.querySelectorAll(".ruler-tick")).map((tick) => tick.getBoundingClientRect().left);
        const numbers = Array.from(document.querySelectorAll(".ruler-tick-number")).map((number) => {
   const range = document.createRange();
   range.selectNodeContents(number);
   return range.getBoundingClientRect().right;
 });
        return {
          count: numbers.length,
          lastTick: Math.max(...ticks) - ruler.right,
   lastNumber: Math.max(...numbers) - ruler.right,
          gap: button.left - view.right
        };
      });
      expect(report.count, label).toBeGreaterThan(5);
      expect(report.lastTick, label).toBeLessThanOrEqual(1);
      expect(report.lastNumber, label).toBeLessThanOrEqual(1);
      expect(report.gap, label).toBeGreaterThan(0);
    };

    for (const width of [1100, 1366, 1536, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      await check(`${width} px`);
    }

    await page.setViewportSize({ width: 1536, height: 750 });
    await page.locator(".toolbar-dico-btn").click();
    await expect(page.locator(".dico-panel")).toBeVisible();
    await editor.click();
    for (let step = 0; step < 8; step += 1) {
      const before = (await zoom.textContent()) ?? "";
      await page.keyboard.press("Control++");
      await expect(zoom).not.toHaveText(before);
      await check(`dictionnaire, zoom ${await zoom.textContent()}`);
    }
  } finally {
    await launched.close();
  }
});
