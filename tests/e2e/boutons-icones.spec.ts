// tests/e2e/boutons-icones.spec.ts
// Les boutons d ajout montrent une icone dessinee, sans signe plus ecrit.
import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";
import { launchApp } from "./app";

test("Nouveau projet: icone et texte sans signe plus", async () => {
  const app = await launchApp();
  try {
    const bouton = app.page.locator("#btnNewProject");
    await expect(bouton).toBeVisible({ timeout: 30000 });
    await expect(bouton.locator("svg.ui-icon")).toHaveCount(1);
    await expect(bouton).not.toContainText("+");
  } finally {
    await app.close();
  }
});

test("Les quatre boutons ont leur icone et les textes n ont plus de signe plus", () => {
  const lire = (nom: string): string => fs.readFileSync(path.resolve("src", "renderer", nom), "utf8");
  const icone = "name=" + String.fromCharCode(34) + "plus" + String.fromCharCode(34);
  const fichiers = [
    "components/menu/ProjectsPage.tsx",
    "components/editor/NotesPanel.tsx",
    "components/editor/modals/ReplaceModal.tsx",
    "components/editor/modals/StatsModal.tsx"
  ];
  for (const nom of fichiers) expect(lire(nom), nom).toContain(icone);
  const textes = lire("i18n/dict-fr.ts") + lire("i18n/dict-en.ts");
  for (const cle of ["newProject", "goalNew", "autoRepAdd", "commentAddBtn"]) {
    expect(textes).not.toContain(cle + ": " + String.fromCharCode(39) + "+ ");
  }
});
