// tests/e2e-tauri/menu-tauri.spec.ts
// Lot T9b : contenu du menu du clic droit et ajout d un commentaire.
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { novelConfigChapters, openProject } from "../e2e/projet";
import { launchTauri } from "./app-tauri";

const NOM = "Roman menu";

test("Tauri : menu du clic droit sans entrees de navigateur, avec commentaire", async () => {
  test.setTimeout(200000);
  const app = await launchTauri(novelConfigChapters(NOM, [["Chapitre 1", ["Bonjour le monde entier."]]]));
  try {
    const page = app.page;
    const editor = await openProject(page, NOM);
    const paragraphe = editor.locator("p").first();
    await paragraphe.dblclick({ position: { x: 10, y: 8 } });
    await paragraphe.click({ button: "right", position: { x: 10, y: 8 } });
    const fichier = path.join(app.dataDir, "test-menu.txt");
    const lire = (): string => (fs.existsSync(fichier) ? fs.readFileSync(fichier, "utf8") : "");
    await expect.poll(lire).toContain("Ajouter un commentaire");
    const noms = lire().split(String.fromCharCode(10)).map((ligne) => ligne.split("|")[0]);
    expect(noms).toContain("copy");
    expect(noms).toContain("paste");
    for (const interdit of ["back", "reload", "saveAs", "print", "inspectElement"]) {
      expect(noms).not.toContain(interdit);
    }
    await page.evaluate(() => (window as unknown as { __scriptoriumAddComment: () => void }).__scriptoriumAddComment());
    await expect(page.locator(".notes-panel")).toBeVisible();
  } finally {
    await app.close();
  }
});
