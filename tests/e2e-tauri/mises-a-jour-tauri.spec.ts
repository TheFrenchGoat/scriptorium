// tests/e2e-tauri/mises-a-jour-tauri.spec.ts
// Lot T11c2: recherche, telechargement signe (cle d essai) et installation
// simulee, avec un serveur local. La vraie cle n est jamais utilisee.
import { expect, test } from "@playwright/test";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createDataDir, removeDataDir, ROOT } from "../e2e/app";
import { launchTauri } from "./app-tauri";

type Info = { version: string; state: string; percent: number } | null;
type Api = {
  checkForUpdates(): Promise<void>;
  confirmUpdateDownload(): Promise<void>;
  quitAndInstall(): Promise<void>;
  getPendingUpdate(): Promise<Info>;
  onUpdateNotAvailable(callback: () => void): void;
  onUpdateError(callback: (message: string, during: string) => void): void;
};
type Fenetre = { api?: Api; suivi: string[] };

function signer(args: string[]): void {
  const env = { ...process.env };
  delete env.TAURI_SIGNING_PRIVATE_KEY;
  delete env.TAURI_SIGNING_PRIVATE_KEY_PATH;
  delete env.TAURI_SIGNING_PRIVATE_KEY_PASSWORD;
  const cli = path.join(ROOT, "node_modules", "@tauri-apps", "cli", "tauri.js");
  const result = spawnSync(process.execPath, [cli, "signer", ...args], { env, encoding: "utf8" });
  expect(result.status, result.stderr).toBe(0);
}

test("Tauri: mise a jour signee, signature fausse refusee", async () => {
  test.setTimeout(200000);
  const travail = createDataDir();
  const dir = createDataDir();
  const cle = path.join(travail, "essai.key");
  const fichier = path.join(travail, "setup.exe");
  const autre = path.join(travail, "autre.exe");
  const contenu = Buffer.from("faux installateur ".repeat(5000));
  fs.writeFileSync(fichier, contenu);
  fs.writeFileSync(autre, "autre contenu");
  signer(["generate", "--ci", "-p", "essai", "-w", cle]);
  signer(["sign", "-f", cle, "-p", "essai", fichier]);
  signer(["sign", "-f", cle, "-p", "essai", autre]);
  const lire = (nom: string): string => fs.readFileSync(nom, "utf8").trim();

  const annonce = { version: "0.0.1", signature: lire(fichier + ".sig") };
  let base = "";
  const serveur = http.createServer((request, response) => {
    if (request.url === "/setup.exe") {
      response.writeHead(200, { "Content-Length": String(contenu.length) });
      response.end(contenu);
      return;
    }
    const platforms = { "windows-x86_64": { signature: annonce.signature, url: base + "/setup.exe" } };
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ version: annonce.version, platforms }));
  });
  await new Promise<void>((resolve) => serveur.listen(0, "127.0.0.1", () => resolve()));
  const adresse = serveur.address();
  base = "http://127.0.0.1:" + String(adresse && typeof adresse === "object" ? adresse.port : 0);
  const reglage = base + "/latest.json" + String.fromCharCode(10) + lire(cle + ".pub");
  fs.writeFileSync(path.join(dir, "test-update.txt"), reglage, "utf8");

  const app = await launchTauri({ language: "fr" }, { dataDir: dir });
  try {
    const page = app.page;
    await page.waitForFunction(() => Boolean((window as unknown as Fenetre).api));
    await page.evaluate(() => {
      const w = window as unknown as Fenetre;
      w.suivi = [];
      w.api!.onUpdateNotAvailable(() => w.suivi.push("aucune"));
      w.api!.onUpdateError((message, during) => w.suivi.push("erreur " + during + " " + message));
    });
    const chercher = () => page.evaluate(() => (window as unknown as Fenetre).api!.checkForUpdates());
    const telecharger = () => page.evaluate(() => (window as unknown as Fenetre).api!.confirmUpdateDownload());
    const etat = () => page.evaluate(() => (window as unknown as Fenetre).api!.getPendingUpdate());
    const suivi = () => page.evaluate(() => (window as unknown as Fenetre).suivi);

    await chercher();
    expect(await suivi()).toEqual(["aucune"]);
    expect(await etat()).toBeNull();

    annonce.version = "9.9.9";
    annonce.signature = lire(autre + ".sig");
    await chercher();
    expect(await etat()).toMatchObject({ version: "9.9.9", state: "available" });
    await telecharger();
    expect((await suivi()).some((ligne) => ligne.startsWith("erreur download"))).toBe(true);
    expect(await etat()).toMatchObject({ state: "available" });

    annonce.signature = lire(fichier + ".sig");
    await chercher();
    await telecharger();
    expect(await etat()).toEqual({ version: "9.9.9", state: "downloaded", percent: 100 });
    expect(fs.existsSync(path.join(dir, "test-install.txt"))).toBe(false);
    await page.evaluate(() => (window as unknown as Fenetre).api!.quitAndInstall());
    expect(lire(path.join(dir, "test-install.txt"))).toBe("9.9.9");
  } finally {
    await app.close();
    serveur.close();
    removeDataDir(dir);
    removeDataDir(travail);
  }
});
