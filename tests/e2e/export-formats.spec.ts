// tests/e2e/export-formats.spec.ts
// Modeles d'impression du roman : le PDF a bien la taille de page choisie.
import { expect, test } from "@playwright/test";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { launchApp } from "./app";
import { novelConfigChapters, openProject } from "./projet";

test("modeles poche et grand format : taille de page du PDF", async () => {
  const name = "Essai formats";
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "scriptorium-e2e-formats-"));
  const launched = await launchApp(novelConfigChapters(name, [["Un", ["Premier texte du livre."]]]));
  try {
    const page = launched.page;
    await openProject(page, name);
    // Rang dans la liste des modeles, puis taille attendue en points.
    for (const [rank, width, height] of [[2, 312, 510], [3, 439, 680]] as const) {
      const target = path.join(dir, rank + ".pdf");
      await launched.app.evaluate(({ dialog }, filePath) => {
 (dialog as unknown as Record<string, unknown>).showSaveDialog = async () => ({ canceled: false, filePath });
      }, target);
      await page.locator("#btnExportMenu").click();
      await page.locator(".dropdown-menu").getByText("Exporter le document").click();
      const select = page.locator('.export-modal [aria-label="Modèle"]').first();
      await select.click();
      await page.keyboard.press("Home");
      for (let step = 0; step < rank; step += 1) await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await expect(select).toContainText(rank === 2 ? "poche" : "Grand format");
      await page.locator(".export-confirm").click();
      await expect(page.locator("#infoModalMessage")).toBeVisible({ timeout: 60000 });
      await page.keyboard.press("Escape");
      const box = /\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/.exec(fs.readFileSync(target).toString("latin1"));
      expect(Math.abs(Number(box?.[1]) - width)).toBeLessThan(3);
      expect(Math.abs(Number(box?.[2]) - height)).toBeLessThan(3);
    }
  } finally {
    await launched.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("apercu : la place du numero de page suit la case", async () => {
  const name = "Essai numeros";
  const launched = await launchApp(novelConfigChapters(name, [["Un", ["Premier texte du livre."]]]));
  try {
    const page = launched.page;
    await openProject(page, name);
    await page.locator("#btnExportMenu").click();
    await page.locator(".dropdown-menu").getByText("Exporter le document").click();
    const numbers = page.locator(".export-preview .preview-number");
    await expect(numbers.first()).toHaveText("#");
    await page.locator(".export-modal").getByLabel(/num.ros de page/i).uncheck();
    await expect(numbers).toHaveCount(0);
  } finally {
    await launched.close();
  }
});
