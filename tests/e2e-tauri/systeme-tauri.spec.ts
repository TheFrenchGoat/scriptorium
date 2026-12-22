// tests/e2e-tauri/systeme-tauri.spec.ts
// Lot T9a : plein ecran et liens externes sous Tauri.
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { launchTauri } from "./app-tauri";

type Fonctions = Record<string, (...args: unknown[]) => Promise<unknown>>;
type Fenetre = {
  api?: Fonctions;
  __TAURI_INTERNALS__: { invoke: (command: string, args: unknown) => Promise<unknown> };
};

test("Tauri : plein ecran et liens web seulement", async () => {
  test.setTimeout(150000);
  const app = await launchTauri({ language: "fr" });
  try {
    const page = app.page;
    await page.waitForFunction(() => Boolean((window as unknown as Fenetre).api));
    const plein = (enabled: boolean): Promise<unknown> =>
      page.evaluate((value) => (window as unknown as Fenetre).__TAURI_INTERNALS__.invoke("set_full_screen", { enabled: value }), enabled);
    const appel = (nom: string, arg: unknown): Promise<unknown> =>
      page.evaluate((input) => (window as unknown as Fenetre).api![input.nom](input.arg), { nom, arg });

    await expect.poll(() => plein(true)).toBe(true);
    await expect.poll(() => plein(false)).toBe(false);
    await appel("setFullScreen", true);
    await appel("setFullScreen", false);

    const note = path.join(app.dataDir, "test-link.txt");
    const adresse = "https://www.java.com/fr/download/?a=1&b=2";
    await appel("openExternalLink", adresse);
    expect(fs.readFileSync(note, "utf8")).toBe(adresse);
    for (const refus of ["file:///C:/x.exe", "javascript:alert(1)", "https://a b", "calc.exe"]) {
      await expect(appel("openExternalLink", refus)).rejects.toThrow();
    }
    expect(fs.readFileSync(note, "utf8")).toBe(adresse);
  } finally {
    await app.close();
  }
});
