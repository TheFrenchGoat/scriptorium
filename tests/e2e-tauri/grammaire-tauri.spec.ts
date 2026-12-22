// tests/e2e-tauri/grammaire-tauri.spec.ts
// Lot T10 : LanguageTool sous Tauri (vrai serveur, puis installation simulee).
import { expect, test, type Page } from "@playwright/test";
import AdmZip from "adm-zip";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createDataDir, readConfig, removeDataDir } from "../e2e/app";
import { launchTauri } from "./app-tauri";

type Fonctions = Record<string, (...args: unknown[]) => Promise<unknown>>;
type Fenetre = { api?: Fonctions; suivi?: string[] };
type Lu = { grammarPrefs?: { languageToolPath?: string } };

async function appel(page: Page, nom: string, args: unknown[] = []): Promise<unknown> {
  await page.waitForFunction(() => Boolean((window as unknown as Fenetre).api));
  return page.evaluate((input) => (window as unknown as Fenetre).api![input.nom](...input.args), { nom, args });
}

function portLibre(): Promise<number> {
  return new Promise((resolve) => {
    const serveur = net.createServer();
    serveur.listen(0, "127.0.0.1", () => {
      const adresse = serveur.address();
      const port = adresse && typeof adresse === "object" ? adresse.port : 0;
      serveur.close(() => resolve(port));
    });
  });
}

test("Tauri : LanguageTool demarre et corrige une phrase", async () => {
  const dossier = process.env.SCRIPTORIUM_TEST_LT ?? "";
  test.skip(!dossier, "LanguageTool non indique");
  test.setTimeout(200000);
  const port = await portLibre();
  const app = await launchTauri({ language: "fr", grammarPrefs: { enabled: false, languageToolPath: dossier, port } });
  try {
    expect(await appel(app.page, "checkJavaAvailable")).toMatchObject({ available: true, outdated: false });
    await expect(appel(app.page, "checkGrammar", ["Bonjour", "fr"])).rejects.toThrow();
    expect(await appel(app.page, "startGrammarServer")).toEqual({ port });
    expect(await appel(app.page, "startGrammarServer")).toEqual({ port });
    const fautes = (await appel(app.page, "checkGrammar", ["Les chien mange.", "fr"])) as { replacements: string[] }[];
    expect(fautes.length).toBeGreaterThan(0);
  } finally {
    await app.close();
  }
});

test("Tauri : installation et choix du dossier LanguageTool", async () => {
  test.setTimeout(200000);
  const dir = createDataDir();
  const actuel = path.join(dir, "languagetool-install-actuel");
  const reste = path.join(dir, "languagetool-install-reste");
  fs.mkdirSync(actuel);
  fs.mkdirSync(reste);
  const archive = (nom: string, entrees: string[]): string => {
    const zip = new AdmZip();
    for (const entree of entrees) zip.addFile(entree, Buffer.from("x"));
    const fichier = path.join(dir, nom);
    zip.writeZip(fichier);
    return pathToFileURL(fichier).href;
  };
  const bonne = archive("bonne.zip", ["LT/languagetool-server.jar", "LT/libs/a.jar"]);
  const mauvaise = archive("mauvaise.zip", ["LT/languagetool-server.jar"]);
  const adresse = path.join(dir, "test-lt-url.txt");
  try {
    const prefs = { enabled: false, languageToolPath: actuel, port: 8099 };
    const app = await launchTauri({ language: "fr", grammarPrefs: prefs }, { dataDir: dir });
    try {
      const page = app.page;
      await page.waitForFunction(() => Boolean((window as unknown as Fenetre).api));
      await page.evaluate(() => {
        const fenetre = window as unknown as Fenetre & { api: { onGrammarInstallProgress: (f: (d: { phase: string; percent: number }) => void) => void } };
        fenetre.suivi = [];
        fenetre.api.onGrammarInstallProgress((d) => fenetre.suivi!.push(d.phase + " " + d.percent));
      });
      fs.writeFileSync(adresse, bonne, "utf8");
      const installe = path.join(dir, "languagetool", "LT");
      const resultat = (await appel(page, "installLanguageToolAuto")) as { folderPath: string };
      expect(path.resolve(resultat.folderPath).toLowerCase()).toBe(installe.toLowerCase());
      expect(fs.existsSync(path.join(installe, "languagetool-server.jar"))).toBe(true);
      expect(fs.existsSync(actuel)).toBe(true);
      expect(fs.existsSync(reste)).toBe(false);
      await expect.poll(() => page.evaluate(() => (window as unknown as Fenetre).suivi)).toContain("extract 100");

      fs.writeFileSync(adresse, mauvaise, "utf8");
      await expect(appel(page, "installLanguageToolAuto")).rejects.toThrow();
      expect(fs.existsSync(path.join(installe, "libs", "a.jar"))).toBe(true);

      const choix = path.join(dir, "test-dialog.txt");
      fs.writeFileSync(choix, actuel, "utf8");
      expect(await appel(page, "selectLanguageToolFolder")).toEqual({ canceled: false, valid: false });
      fs.writeFileSync(choix, installe, "utf8");
      expect(await appel(page, "selectLanguageToolFolder")).toMatchObject({ canceled: false, valid: true });
    } finally {
      await app.close();
    }
    const lu = readConfig(dir) as Lu;
    expect(lu.grammarPrefs?.languageToolPath?.toLowerCase()).toContain("languagetool");
  } finally {
    removeDataDir(dir);
  }
});
