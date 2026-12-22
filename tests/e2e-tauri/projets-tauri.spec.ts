// tests/e2e-tauri/projets-tauri.spec.ts
// Lot T5c : projets et reglages sous Tauri, dans un dossier temporaire.
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import type { ScriptoriumApi } from "../../src/shared/types";
import { createDataDir, readConfig, removeDataDir } from "../e2e/app";
import { launchTauri } from "./app-tauri";

type Fenetre = { api: ScriptoriumApi };
type Lu = {
  theme?: string;
  language?: string;
  projectFilesMigrated?: boolean;
  projects?: Record<string, { chapters?: Record<string, string> }>;
};

const NOM = "Roman Tauri";
const CHAPITRE = "Chapitre 1";
const CARTE = "#projectsList [role=button][aria-label=" + JSON.stringify(NOM) + "]";

test("Tauri : projets et reglages enregistres puis retrouves apres redemarrage", async () => {
  test.setTimeout(200000);
  const dir = createDataDir();
  const projet = { projectType: "novel", chapters: { [CHAPITRE]: "<p>Debut</p>" }, world: {}, writingSessions: [], goals: [] };
  try {
    const first = await launchTauri({ language: "fr", theme: "dark", projects: { [NOM]: projet } }, { dataDir: dir });
    try {
      await expect(first.page.locator(CARTE)).toBeVisible({ timeout: 30000 });
      await first.page.evaluate(async (input) => {
        const api = (window as unknown as Fenetre).api;
        await api.saveProjectChapter(input.nom, input.chapitre, "<p>Texte Tauri</p>");
        await api.saveTheme("christmas");
        await api.saveLanguage("en");
      }, { nom: NOM, chapitre: CHAPITRE });
    } finally {
      await first.close();
    }

    const lu = readConfig(dir) as Lu;
    expect(lu.theme).toBe("christmas");
    expect(lu.language).toBe("en");
    expect(lu.projectFilesMigrated).toBe(true);
    expect(lu.projects?.[NOM]?.chapters?.[CHAPITRE]).toBe("<p>Texte Tauri</p>");
    const brut = JSON.parse(fs.readFileSync(path.join(dir, "config.json"), "utf8")) as { projects: unknown };
    expect(brut.projects).toEqual({});
    expect(fs.existsSync(path.join(dir, "config.avant-1.5.4.json"))).toBe(true);

    const second = await launchTauri(undefined, { dataDir: dir });
    try {
      await expect(second.page.locator(CARTE)).toBeVisible({ timeout: 30000 });
      const texte = await second.page.evaluate(async (input) => {
        const all = await (window as unknown as Fenetre).api.getProjects();
        return all[input.nom]?.chapters?.[input.chapitre];
      }, { nom: NOM, chapitre: CHAPITRE });
      expect(texte).toBe("<p>Texte Tauri</p>");
    } finally {
      await second.close();
    }
  } finally {
    removeDataDir(dir);
  }
});
