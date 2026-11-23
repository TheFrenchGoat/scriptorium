// tests/e2e/fichiers-projets.spec.ts
// Rangement des projets en fichiers (version 1.5.4) : un fichier par projet
// dans le dossier projets, transfert depuis config.json, renommage, suppression
// (deplacement dans projets/supprimes, jamais d'effacement), transfert
// interrompu, retour d'une ancienne version, fichier abime, ordre des projets.
// Les appels passent par window.api, comme ceux de l'interface.

import { expect, test, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createDataDir, launchApp, removeDataDir, type LaunchedApp } from './app';
import { novelConfig } from './projet';

interface TestApi {
  getProjects(): Promise<Record<string, unknown>>;
  saveProjects(projects: Record<string, unknown>): Promise<unknown>;
  saveProjectChapter(projectName: string, chapterName: string, html: string): Promise<unknown>;
}

interface StoredFile {
  fileName: string;
  format: unknown;
  name: unknown;
  savedAt: unknown;
  data: unknown;
}

interface ProjectShape {
  chapters?: Record<string, unknown>;
}

const CHAPTER = 'Chapitre 1';
const CONFIG_COPY = 'config.avant-1.5.4.json';
const A_GRAVE = String.fromCharCode(224);
const E_GRAVE = String.fromCharCode(232);
const E_ACUTE = String.fromCharCode(233);
const E_CIRC = String.fromCharCode(234);
const I_CIRC = String.fromCharCode(238);
const O_CIRC = String.fromCharCode(244);

function trimDashes(text: string): string {
  let start = 0;
  let end = text.length;
  while (start < end && text.charAt(start) === '-') start += 1;
  while (end > start && text.charAt(end - 1) === '-') end -= 1;
  return text.slice(start, end);
}

/** Meme calcul que projectFileName (src/main/project-files.ts). */
function expectedFileName(name: string): string {
  const simplified = name.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase();
  const simple = trimDashes(trimDashes(simplified).slice(0, 40)) || 'projet';
  const digest = createHash('sha256').update(name, 'utf8').digest('hex').slice(0, 12);
  return simple + '-' + digest + '.json';
}

function json(value: unknown): string {
  return JSON.stringify(value);
}

/**
 * Cles ajoutees par l'interface au chargement d'un projet (mise a jour du
 * format du monde). Elles sont retirees avant de comparer au projet d'origine.
 */
const ADDED_BY_APP = ['wbFormat', 'wbCategories'];

function withoutAdded(value: unknown): unknown {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  const copy: Record<string, unknown> = { ...(value as Record<string, unknown>) };
  for (const key of ADDED_BY_APP) delete copy[key];
  return copy;
}

function isUpgraded(data: unknown): boolean {
  return Boolean(data) && typeof data === 'object' && Reflect.get(data as object, 'wbFormat') === 2;
}

/** Attend que l'interface ait enregistre la mise a jour du monde de ces projets. */
async function waitUpgraded(dir: string, names: string[]): Promise<void> {
  await expect
    .poll(
      () => {
 try {
          const stored = storedByName(dir);
   return names.every((name) => isUpgraded(stored.get(name)?.data));
        } catch {
          return false;
 }
      },
      { timeout: 15000 }
    )
    .toBe(true);
}

/** Projet d'essai complet (meme forme que les autres tests), un chapitre. */
function sampleProject(name: string, text: string): unknown {
  const config = novelConfig(name, CHAPTER, [text]);
  const projects = config.projects as Record<string, unknown>;
  return projects[name];
}

function baseConfig(projects: Record<string, unknown>, extra?: Record<string, unknown>): Record<string, unknown> {
  return {
    language: 'fr',
    theme: 'dark',
    currentProject: null,
    nativeSpellcheckEnabled: false,
    projects,
    ...extra
  };
}

function projectsDir(dataDir: string): string {
  return path.join(dataDir, 'projets');
}

function deletedDir(dataDir: string): string {
  return path.join(projectsDir(dataDir), 'supprimes');
}

function listFiles(dir: string): string[] {
  try {
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

function jsonFiles(dir: string): string[] {
  return listFiles(dir).filter((fileName) => fileName.toLowerCase().endsWith('.json'));
}

function readJson(file: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function readStored(dir: string, fileName: string): StoredFile {
  const parsed = readJson(path.join(dir, fileName));
  if (!parsed) throw new Error('Fichier de projet illisible : ' + fileName);
  return { fileName, format: parsed.format, name: parsed.name, savedAt: parsed.savedAt, data: parsed.data };
}

function storedByName(dir: string): Map<string, StoredFile> {
  const result = new Map<string, StoredFile>();
  for (const fileName of jsonFiles(dir)) {
    const stored = readStored(dir, fileName);
    if (typeof stored.name === 'string') result.set(stored.name, stored);
  }
  return result;
}

function configOf(dataDir: string): Record<string, unknown> | null {
  return readJson(path.join(dataDir, 'config.json'));
}

function writeConfig(dataDir: string, config: Record<string, unknown>): void {
  fs.writeFileSync(path.join(dataDir, 'config.json'), JSON.stringify(config), 'utf8');
}

/** Ecrit un fichier de projet comme le ferait Scriptorium (format 1). */
function writeProjectFile(dataDir: string, name: string, data: unknown): string {
  const dir = projectsDir(dataDir);
  fs.mkdirSync(dir, { recursive: true });
  const fileName = expectedFileName(name);
  const content = { format: 1, name, savedAt: '2026-01-01T00:00:00.000Z', data };
  fs.writeFileSync(path.join(dir, fileName), JSON.stringify(content), 'utf8');
  return fileName;
}

/** Noms des projets dans l'ordre renvoye a l'interface (attend la fin du transfert). */
async function apiNames(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const api = (window as unknown as { api: TestApi }).api;
    return Object.keys(await api.getProjects());
  });
}

async function apiProjects(page: Page): Promise<Record<string, unknown>> {
  return page.evaluate(async () => {
    const api = (window as unknown as { api: TestApi }).api;
    return api.getProjects();
  });
}

async function apiSave(page: Page, projects: Record<string, unknown>): Promise<void> {
  await page.evaluate(async (list) => {
    await (window as unknown as { api: TestApi }).api.saveProjects(list);
  }, projects);
}

async function apiChapter(page: Page, project: string, chapter: string, html: string): Promise<void> {
  await page.evaluate(async (args) => {
    await (window as unknown as { api: TestApi }).api.saveProjectChapter(args.project, args.chapter, args.html);
  }, { project, chapter, html });
}

/** Avertissement de rangement garde en memoire par Scriptorium pendant les tests ('' : aucun). */
async function storageWarning(launched: LaunchedApp): Promise<string> {
  const value: unknown = await launched.app.evaluate(
    () => Reflect.get(globalThis, 'scriptoriumProjectWarning') as unknown
  );
  return typeof value === 'string' ? value : '';
}

function chapterOf(data: unknown): unknown {
  const project = data as ProjectShape | undefined;
  return project?.chapters?.[CHAPTER];
}

test('Noms speciaux : un fichier par projet, transfert puis relecture a l identique', async () => {
  const names = [
    'Roman de la for' + E_CIRC + 't',
    'R' + E_ACUTE + 'cit : "Tome 1" / ' + E_ACUTE + 'bauche ?*',
    'ROMAN',
    'roman',
    String.fromCodePoint(0x1f4d6) + ' Carnet',
    '***',
    'Une tr' + E_GRAVE + 's longue histoire' + ' de pirates'.repeat(8)
  ];
  const projects: Record<string, unknown> = {};
  names.forEach((name, index) => {
    projects[name] = sampleProject(
      name,
      'Texte ' + index + ' : ' + A_GRAVE + ' l' + E_ACUTE + 't' + E_ACUTE + ', "guillemets" & <balises>'
    );
  });
  const expectedFiles = names.map((name) => expectedFileName(name)).sort();
  const dataDir = createDataDir();
  const dir = projectsDir(dataDir);
  try {
    const first = await launchApp(baseConfig(projects), { dataDir });
    try {
      expect(await apiNames(first.page)).toEqual(names);
    } finally {
      await first.close();
    }

    expect(listFiles(dir)).toEqual(expectedFiles);
    const stored = storedByName(dir);
    for (const name of names) {
      const entry = stored.get(name);
      expect(entry, name).toBeTruthy();
      expect(entry?.format).toBe(1);
      expect(entry?.fileName).toBe(expectedFileName(name));
      expect(json(withoutAdded(entry?.data))).toBe(json(projects[name]));
    }
    const config = configOf(dataDir);
    expect(config?.projectFilesMigrated).toBe(true);
    expect(config?.projects).toEqual({});
    expect(config?.projectOrder).toEqual(names);
    const copy = readJson(path.join(dataDir, CONFIG_COPY));
    expect(json(copy?.projects)).toBe(json(projects));
    expect(listFiles(deletedDir(dataDir))).toEqual([]);

    const second = await launchApp(undefined, { dataDir });
    try {
      expect(await apiNames(second.page)).toEqual(names);
      const reread = await apiProjects(second.page);
      for (const name of names) {
        expect(json(withoutAdded(reread[name]))).toBe(json(projects[name]));
      }
    } finally {
      await second.close();
    }
    expect(listFiles(dir)).toEqual(expectedFiles);
    expect(configOf(dataDir)?.projectOrder).toEqual(names);
  } finally {
    removeDataDir(dataDir);
  }
});

test('Renommage, suppression et chapitre : seuls les bons fichiers changent', async () => {
  const nameA = 'Premier projet';
  const nameB = 'Deuxi' + E_GRAVE + 'me projet';
  const nameC = 'Projet ' + A_GRAVE + ' supprimer';
  const renamed = 'Deuxi' + E_GRAVE + 'me projet renomm' + E_ACUTE;
  const newHtml = '<p>Nouveau texte enregistr' + E_ACUTE + '</p>';
  const projects: Record<string, unknown> = {
    [nameA]: sampleProject(nameA, 'Texte A'),
    [nameB]: sampleProject(nameB, 'Texte B'),
    [nameC]: sampleProject(nameC, 'Texte C')
  };
  const dataDir = createDataDir();
  const dir = projectsDir(dataDir);
  const trash = deletedDir(dataDir);
  try {
    let current: Record<string, unknown> = {};
    const first = await launchApp(baseConfig(projects), { dataDir });
    try {
      expect(await apiNames(first.page)).toEqual([nameA, nameB, nameC]);
      // Au chargement, l'interface met a jour le format du monde et enregistre :
      // on attend la fin de cet enregistrement et on repart des projets a jour.
      await waitUpgraded(dir, [nameA, nameB, nameC]);
      current = await apiProjects(first.page);
      for (const name of [nameA, nameB, nameC]) {
        expect(json(withoutAdded(current[name]))).toBe(json(projects[name]));
      }
      const savedAtA = storedByName(dir).get(nameA)?.savedAt;
      expect(typeof savedAtA).toBe('string');

      // Renommage : le nouveau fichier est ecrit, l'ancien part dans supprimes.
      await apiSave(first.page, { [nameA]: current[nameA], [renamed]: current[nameB], [nameC]: current[nameC] });
      let stored = storedByName(dir);
      expect(Array.from(stored.keys()).sort()).toEqual([nameA, renamed, nameC].sort());
      expect(stored.get(renamed)?.fileName).toBe(expectedFileName(renamed));
      expect(json(stored.get(renamed)?.data)).toBe(json(current[nameB]));
      expect(stored.get(nameA)?.savedAt).toBe(savedAtA);
      let deleted = jsonFiles(trash);
      expect(deleted.length).toBe(1);
      expect(deleted[0].startsWith(expectedFileName(nameB).slice(0, -5) + '--')).toBe(true);
      expect(readStored(trash, deleted[0]).name).toBe(nameB);
      expect(configOf(dataDir)?.projectOrder).toEqual([nameA, renamed, nameC]);

      // Suppression : le fichier part dans supprimes, rien n'est efface.
      await apiSave(first.page, { [nameA]: current[nameA], [renamed]: current[nameB] });
      stored = storedByName(dir);
      expect(Array.from(stored.keys()).sort()).toEqual([nameA, renamed].sort());
      deleted = jsonFiles(trash);
      expect(deleted.length).toBe(2);
      expect(deleted.map((fileName) => readStored(trash, fileName).name).sort()).toEqual([nameB, nameC].sort());

      // Chapitre : seul le fichier de son projet est reecrit.
      const savedAtRenamed = stored.get(renamed)?.savedAt;
      await apiChapter(first.page, nameA, CHAPTER, newHtml);
      stored = storedByName(dir);
      expect(chapterOf(stored.get(nameA)?.data)).toBe(newHtml);
      expect(stored.get(renamed)?.savedAt).toBe(savedAtRenamed);
      expect(configOf(dataDir)?.projectOrder).toEqual([nameA, renamed]);
    } finally {
      await first.close();
    }

    const second = await launchApp(undefined, { dataDir });
    try {
      expect(await apiNames(second.page)).toEqual([nameA, renamed]);
      const reread = await apiProjects(second.page);
      expect(chapterOf(reread[nameA])).toBe(newHtml);
      expect(json(reread[renamed])).toBe(json(current[nameB]));
    } finally {
      await second.close();
    }
    expect(jsonFiles(trash).length).toBe(2);
  } finally {
    removeDataDir(dataDir);
  }
});

test('Transfert interrompu : repris au lancement suivant, fichier en trop mis de cote', async () => {
  const nameA = 'Roman ' + A_GRAVE + ' reprendre';
  const nameB = 'Nouvelle';
  const ghost = 'Fant' + O_CIRC + 'me';
  const projects: Record<string, unknown> = {
    [nameA]: sampleProject(nameA, 'Version compl' + E_GRAVE + 'te'),
    [nameB]: sampleProject(nameB, 'Texte B')
  };
  const dataDir = createDataDir();
  const dir = projectsDir(dataDir);
  const trash = deletedDir(dataDir);
  try {
    // Etat laisse par un transfert interrompu : config.json encore plein,
    // un projet a moitie recopie et un fichier qui n'a plus de projet.
    writeConfig(dataDir, baseConfig(projects));
    writeProjectFile(dataDir, nameA, sampleProject(nameA, 'Version partielle'));
    writeProjectFile(dataDir, ghost, sampleProject(ghost, 'Reste'));

    const launched = await launchApp(undefined, { dataDir });
    try {
      expect(await apiNames(launched.page)).toEqual([nameA, nameB]);
    } finally {
      await launched.close();
    }

    const stored = storedByName(dir);
    expect(Array.from(stored.keys()).sort()).toEqual([nameA, nameB].sort());
    expect(json(withoutAdded(stored.get(nameA)?.data))).toBe(json(projects[nameA]));
    expect(json(withoutAdded(stored.get(nameB)?.data))).toBe(json(projects[nameB]));
    const deleted = jsonFiles(trash);
    expect(deleted.length).toBe(1);
    expect(readStored(trash, deleted[0]).name).toBe(ghost);
    const config = configOf(dataDir);
    expect(config?.projectFilesMigrated).toBe(true);
    expect(config?.projects).toEqual({});
    expect(config?.projectOrder).toEqual([nameA, nameB]);
    expect(fs.existsSync(path.join(dataDir, CONFIG_COPY))).toBe(true);
  } finally {
    removeDataDir(dataDir);
  }
});

test('Retour d une ancienne version : projets de config.json repris, ancienne copie gardee', async () => {
  const nameA = 'Roman';
  const nameB = 'Projet ajout' + E_ACUTE;
  const oldA = sampleProject(nameA, 'Ancien texte');
  const newA = sampleProject(nameA, 'Texte modifi' + E_ACUTE + ' avec l ancienne version');
  const projects: Record<string, unknown> = { [nameA]: newA, [nameB]: sampleProject(nameB, 'Texte B') };
  const dataDir = createDataDir();
  const dir = projectsDir(dataDir);
  const trash = deletedDir(dataDir);
  try {
    // Deja transfere une fois, puis une ancienne version a de nouveau rempli config.json.
    writeConfig(dataDir, baseConfig(projects, { projectFilesMigrated: true, projectOrder: [nameA] }));
    writeProjectFile(dataDir, nameA, oldA);

    const launched = await launchApp(undefined, { dataDir });
    try {
      expect(await apiNames(launched.page)).toEqual([nameA, nameB]);
    } finally {
      await launched.close();
    }

    const stored = storedByName(dir);
    expect(Array.from(stored.keys()).sort()).toEqual([nameA, nameB].sort());
    expect(json(withoutAdded(stored.get(nameA)?.data))).toBe(json(newA));
    expect(json(withoutAdded(stored.get(nameB)?.data))).toBe(json(projects[nameB]));
    const deleted = jsonFiles(trash);
    expect(deleted.length).toBe(1);
    const kept = readStored(trash, deleted[0]);
    expect(kept.name).toBe(nameA);
    expect(json(kept.data)).toBe(json(oldA));
    const config = configOf(dataDir);
    expect(config?.projects).toEqual({});
    expect(config?.projectOrder).toEqual([nameA, nameB]);
  } finally {
    removeDataDir(dataDir);
  }
});

test('Fichier abime : mis de cote, signale, les autres projets restent disponibles', async () => {
  const nameA = 'Projet intact';
  const nameB = 'Projet ab' + I_CIRC + 'm' + E_ACUTE;
  const dataDir = createDataDir();
  const dir = projectsDir(dataDir);
  try {
    writeConfig(dataDir, baseConfig({}, { projectFilesMigrated: true, projectOrder: [nameA, nameB] }));
    writeProjectFile(dataDir, nameA, sampleProject(nameA, 'Texte A'));
    const damagedName = expectedFileName(nameB);
    fs.writeFileSync(path.join(dir, damagedName), '{"format":1,"name":"Projet ab', 'utf8');

    const first = await launchApp(undefined, { dataDir });
    try {
      expect(await apiNames(first.page)).toEqual([nameA]);
      await expect.poll(() => storageWarning(first), { timeout: 15000 }).toContain(damagedName);
      const card = first.page.locator('#projectsList [role="button"][aria-label="' + nameA + '"]');
      await expect(card).toBeVisible({ timeout: 30000 });
    } finally {
      await first.close();
    }

    const files = listFiles(dir);
    expect(files.filter((fileName) => fileName.startsWith(damagedName + '.abime-')).length).toBe(1);
    expect(jsonFiles(dir)).toEqual([expectedFileName(nameA)]);
    expect(configOf(dataDir)?.projectOrder).toEqual([nameA]);
    expect(listFiles(deletedDir(dataDir))).toEqual([]);

    const second = await launchApp(undefined, { dataDir });
    try {
      expect(await apiNames(second.page)).toEqual([nameA]);
      expect(await storageWarning(second)).toBe('');
    } finally {
      await second.close();
    }
  } finally {
    removeDataDir(dataDir);
  }
});
