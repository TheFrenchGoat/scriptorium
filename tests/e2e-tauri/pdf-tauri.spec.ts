// tests/e2e-tauri/pdf-tauri.spec.ts
// Lot T8 : export PDF sous Tauri.
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { launchTauri } from "./app-tauri";

type Fonctions = Record<string, (...args: unknown[]) => Promise<unknown>>;
type Fenetre = { api?: Fonctions };

test("Tauri : export PDF, format de page du document, gros fichier", async () => {
  test.setTimeout(200000);
  const app = await launchTauri({ language: "fr" });
  try {
    const page = app.page;
    await page.waitForFunction(() => Boolean((window as unknown as Fenetre).api));
    const appel = (nom: string, args: unknown[]): Promise<unknown> =>
      page.evaluate((input) => (window as unknown as Fenetre).api![input.nom](...input.args), { nom, args });
    const choisir = async (nom: string): Promise<string> => {
      const cible = path.join(app.dataDir, nom);
      fs.writeFileSync(path.join(app.dataDir, "test-dialog.txt"), cible, "utf8");
      await appel("showSaveDialog", [{}]);
      return cible;
    };
    const lire = (fichier: string): string => fs.readFileSync(fichier).toString("latin1");
    const largeur = (pdf: string): number => {
      const apres = pdf.slice(pdf.indexOf("/MediaBox"));
      const valeurs = apres.slice(apres.indexOf("[") + 1, apres.indexOf("]")).trim().split(" ");
      return Number(valeurs[2]);
    };
    const style = "<style>@page { size: A5; margin: 15mm; } .saut { break-before: page; }</style>";
    const html = "<!DOCTYPE html><html><head><meta charset=utf-8>" + style +
      "</head><body><p>Premiere page</p><p class=saut>Seconde page</p></body></html>";

    const premier = await choisir("un.pdf");
    expect(await appel("exportPdf", [premier, html])).toBe(true);
    const pdf = lire(premier);
    expect(pdf.startsWith("%PDF-")).toBe(true);
    expect(pdf.slice(-1024)).toContain("%%EOF");
    expect(largeur(pdf)).toBeGreaterThan(415);
    expect(largeur(pdf)).toBeLessThan(425);
    expect(pdf.split("/MediaBox").length - 1).toBe(2);

    // Document de plus de 3 Mo, second export de la meme session.
    const gros = html.replace("</body>", "<!--" + "x".repeat(3000000) + "--></body>");
    const second = await choisir("deux.pdf");
    await appel("exportPdf", [second, gros]);
    expect(lire(second).startsWith("%PDF-")).toBe(true);

    const interdit = path.join(app.dataDir, "interdit.pdf");
    await expect(appel("exportPdf", [interdit, html])).rejects.toThrow();
    expect(fs.existsSync(interdit)).toBe(false);
  } finally {
    await app.close();
  }
});
