// tests/e2e-tauri/fermeture-tauri.spec.ts
// Lot T5d: la fermeture de la fenetre attend l enregistrement.
import { expect, test, type Page } from "@playwright/test";
import type { ScriptoriumApi } from "../../src/shared/types";
import { createDataDir, readConfig, removeDataDir } from "../e2e/app";
import { caretAtEnd, diskParagraphs, novelConfig, openProject } from "../e2e/projet";
import { launchTauri } from "./app-tauri";

type Fenetre = {
  api: ScriptoriumApi;
  __TAURI_INTERNALS__: { invoke: (command: string) => Promise<unknown> };
};

function journal(page: Page): void {
  page.on("pageerror", (error) => console.log("ERREUR PAGE " + String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") console.log("CONSOLE " + message.text());
  });
}

// Meme chemin que la croix de la fenetre. Moins de 14 s: pas le delai de secours.
async function fermer(page: Page): Promise<void> {
  const debut = Date.now();
  await page
    .evaluate(() => {
      void (window as unknown as Fenetre).__TAURI_INTERNALS__.invoke("test_close");
    })
    .catch(() => undefined);
  await expect.poll(() => page.isClosed(), { timeout: 30000 }).toBe(true);
  expect(Date.now() - debut).toBeLessThan(14000);
}

test("Tauri: la fermeture attend la fin de l enregistrement", async () => {
  test.setTimeout(150000);
  const dir = createDataDir();
  try {
    const app = await launchTauri({ language: "fr", theme: "dark" }, { dataDir: dir });
    try {
      journal(app.page);
      await expect(app.page.locator("#btnNewProject")).toBeVisible({ timeout: 30000 });
      await app.page.evaluate(() => {
        const api = (window as unknown as Fenetre).api;
        api.onBeforeClose(async () => {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          await api.saveTheme("christmas");
        });
      });
      await fermer(app.page);
      expect((readConfig(dir) as { theme?: string }).theme).toBe("christmas");
    } finally {
      await app.close();
    }
  } finally {
    removeDataDir(dir);
  }
});

test("Tauri: texte tape puis fenetre fermee aussitot", async () => {
  test.setTimeout(150000);
  const dir = createDataDir();
  const nom = "Roman fermeture";
  try {
    const app = await launchTauri(novelConfig(nom, "Chapitre 1", ["Debut"]), { dataDir: dir });
    try {
      journal(app.page);
      await openProject(app.page, nom);
      await caretAtEnd(app.page);
      await app.page.keyboard.type(" ajout");
      await fermer(app.page);
      expect(diskParagraphs(dir, nom, "Chapitre 1")).toEqual(["Debut ajout"]);
    } finally {
      await app.close();
    }
  } finally {
    removeDataDir(dir);
  }
});
