// tests/e2e-tauri/sauvegardes-tauri.spec.ts
// Lot T6 : sauvegardes sous Tauri, dans un dossier temporaire.
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import type { ProjectData, ScriptoriumApi } from "../../src/shared/types";
import { launchTauri } from "./app-tauri";

type Fenetre = { api: ScriptoriumApi; __TAURI_INTERNALS__: { invoke: (c: string, a: unknown) => Promise<unknown> } };

test("Tauri : sauvegardes, versions, rotation et renommage sans perte", async () => {
  test.setTimeout(200000);
  const app = await launchTauri({ language: "fr", projects: {} });
  try {
    const page = app.page;
    const racine = path.join(app.dataDir, "backups");
    const nom = "Roman Sauvegarde";
    const faits = await page.evaluate(async (name) => {
      const api = (window as unknown as Fenetre).api;
      const projet = (texte: string) => ({ projectType: "novel", chapters: { Un: texte }, world: {}, writingSessions: [], goals: [] }) as unknown as ProjectData;
      const auto = await api.createBackup(name, projet("<p>V1</p>"));
      const version = await api.createNamedVersion(name, projet("<p>V2<script>x</script></p>"), "Ma version");
      const liste = await api.listBackups(name);
      const restaure = await api.restoreBackup(name, version.fileName);
      const lu = await api.readBackup(name, auto.fileName);
      const colle = await api.sanitizeHtml("<p onclick=1>a<script>b</script></p>");
      return { auto: auto.fileName, version: version.fileName, labels: liste.map((e) => e.label ?? ""), v2: restaure.chapters.Un, v1: lu.chapters.Un, colle };
    }, nom);
    expect(faits.labels.sort()).toEqual(["", "Ma version"]);
    expect(faits.v1).toBe("<p>V1</p>");
    expect(faits.v2).toBe("<p>V2</p>");
    expect(faits.colle).toBe("<p>a</p>");

    const dossier = path.join(racine, nom);
    for (let i = 10; i < 25; i++) fs.writeFileSync(path.join(dossier, "2020-01-01T00-00-" + i + "-000Z.json"), "{}");
    fs.writeFileSync(path.join(dossier, "note.json"), "{}");
    await page.evaluate(async (name) => {
      const api = (window as unknown as Fenetre).api;
      await api.createBackup(name, { chapters: {}, world: {} } as unknown as ProjectData);
    }, nom);
    const restants = fs.readdirSync(dossier);
    expect(restants.length).toBe(12);
    expect(restants).toContain(faits.version);
    expect(restants).toContain(faits.auto);
    expect(restants).toContain("note.json");

    const renommer = (avant: string, apres: string) => page.evaluate(async (input) => {
      await (window as unknown as Fenetre).api.renameProjectBackups(input.avant, input.apres);
    }, { avant, apres });
    await renommer(nom, nom.toUpperCase());
    expect(fs.readdirSync(racine)).toEqual([nom.toUpperCase()]);
    await renommer(nom.toUpperCase(), "Autre : nom");
    expect(fs.readdirSync(racine)).toEqual(["Autre _ nom"]);
    await page.evaluate(async () => {
      await (window as unknown as Fenetre).api.createBackup("Cible", { chapters: {}, world: {} } as unknown as ProjectData);
    });
    await renommer("Autre : nom", "Cible");
    expect(fs.readdirSync(racine)).toEqual(["Cible"]);
    expect(fs.readdirSync(path.join(racine, "Cible")).length).toBe(13);

    await expect(page.evaluate(async (file) => (window as unknown as Fenetre).api.deleteNamedVersion("Cible", file), faits.auto)).rejects.toThrow();
    expect(await page.evaluate(async (file) => (window as unknown as Fenetre).api.deleteNamedVersion("Cible", file), faits.version)).toBe(true);
    expect(fs.readdirSync(path.join(racine, "Cible"))).not.toContain(faits.version);

    for (const chemin of ["config.json", "projets/x.json", "backups/a/b/c.json", "backups/../config.json"]) {
      await expect(page.evaluate(async (p) => (window as unknown as Fenetre).__TAURI_INTERNALS__.invoke("data_delete_backup", { path: p }), chemin)).rejects.toThrow();
    }
    expect(fs.existsSync(path.join(app.dataDir, "config.json"))).toBe(true);
  } finally {
    await app.close();
  }
});
