// src/main/project-files.ts
// RANGEMENT DES PROJETS : un fichier par projet (depuis la version 1.5.4).
//
// - Les projets sont rangés dans le dossier projets, à côté de config.json.
//   Nom du fichier : nom simplifié du projet + empreinte du nom exact + .json.
//   Le vrai nom est rangé dans le fichier (accents et majuscules compris).
// - Les projets sont gardés en mémoire : seuls ceux qui ont changé sont
//   réécrits, de façon sécurisée et sans figer l'application.
// - Une file d'attente par projet : ses écritures passent une par une.
// - Un projet retiré de la liste est déplacé dans projets/supprimes, jamais
//   effacé. Lors d'un renommage, le nouveau fichier est écrit avant le
//   déplacement de l'ancien.
// - Un fichier abîmé est mis de côté (renommé), puis signalé.
// - Transfert au premier lancement : copie complète de config.json, puis chaque
//   projet est écrit, relu et comparé. config.json reste la référence tant
//   que le transfert n'est pas terminé ; en cas d'échec, l'ancien rangement
//   continue et le transfert est retenté au lancement suivant.

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { ProjectData, ProjectsMap } from '../shared/types';
import { pathExists, removeStaleTempFiles, writeFileAtomic } from './backup-files';
import { mainMessage } from './main-texts';
import { store } from './store';

/** Version du format des fichiers de projet. */
const FILE_FORMAT = 1;

/** Dossier des projets, à côté de config.json. */
const PROJECTS_DIR_NAME = 'projets';

/** Sous-dossier des projets retirés de la liste (jamais effacés). */
const DELETED_DIR_NAME = 'supprimes';

/** Copie complète de config.json, faite avant le premier transfert. */
const CONFIG_COPY_NAME = 'config.avant-1.5.4.json';

/** Attente maximale des écritures en cours avant de quitter. */
export const PROJECT_WRITES_TIMEOUT_MS = 10000;

interface CachedProject {
  data: unknown;
  /** JSON du projet tel qu'il a été demandé ; vide après une écriture échouée. */
  serialized: string;
}

interface FileEntry {
  data: unknown;
  serialized: string;
  fileName: string;
}

export interface ProjectStorageReport {
  /** Fichiers abîmés mis de côté (renommés, jamais effacés). */
  damaged: string[];
  /** Projets transférés depuis config.json pendant ce lancement. */
  transferred: number;
  /** Ancien rangement utilisé : config.json reste la référence. */
  legacy: boolean;
  /** Le transfert avait déjà eu lieu, mais les fichiers sont illisibles. */
  unavailable: boolean;
}

let cache = new Map<string, CachedProject>();
let legacyMode = false;
let lastOrderJson = '';
let startPromise: Promise<ProjectStorageReport> | null = null;
const queues = new Map<string, Promise<void>>();
const pending = new Set<Promise<void>>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function projectsDir(): string {
  return path.join(path.dirname(store.path), PROJECTS_DIR_NAME);
}

function deletedDir(): string {
  return path.join(projectsDir(), DELETED_DIR_NAME);
}

function trimDashes(text: string): string {
  let start = 0;
  let end = text.length;
  while (start < end && text.charAt(start) === '-') start += 1;
  while (end > start && text.charAt(end - 1) === '-') end -= 1;
  return text.slice(start, end);
}

/**
 * Nom du fichier d'un projet : nom simplifié (sans accents, en minuscules)
 * suivi d'une empreinte du nom exact. Deux noms différents, même par une
 * majuscule ou un accent, donnent toujours deux fichiers différents.
 */
export function projectFileName(name: string): string {
  const simplified = name.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase();
  const simple = trimDashes(trimDashes(simplified).slice(0, 40)) || 'projet';
  const digest = createHash('sha256').update(name, 'utf8').digest('hex').slice(0, 12);
  return simple + '-' + digest + '.json';
}

function stamp(): string {
  return new Date().toISOString().replace(/[:.]/g, '-') + '-' + Math.random().toString(36).slice(2, 6);
}

function errorCode(error: unknown): string {
  if (error && typeof error === 'object') {
    const code: unknown = Reflect.get(error, 'code');
    if (typeof code === 'string') return code;
  }
  return '';
}

/** Réessaie quelques fois si un antivirus ou l'indexation retient le fichier. */
async function withRetry<T>(action: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await action();
    } catch (error) {
      const code = errorCode(error);
      const retryable = code === 'EPERM' || code === 'EBUSY' || code === 'EACCES';
      if (!retryable || attempt >= 5) throw error;
      await new Promise<void>((resolve) => {
        setTimeout(() => resolve(), 100 * attempt);
      });
    }
  }
}

function delay(ms: number): { promise: Promise<void>; cancel: () => void } {
  let handle: ReturnType<typeof setTimeout> | undefined;
  const promise = new Promise<void>((resolve) => {
    handle = setTimeout(() => resolve(), ms);
  });
  return {
    promise,
    cancel: () => {
      if (handle !== undefined) clearTimeout(handle);
    }
  };
}

function fileContent(name: string, serialized: string): string {
  return (
    '{"format":' +
    FILE_FORMAT +
    ',"name":' +
    JSON.stringify(name) +
    ',"savedAt":' +
    JSON.stringify(new Date().toISOString()) +
    ',"data":' +
    serialized +
    '}'
  );
}

async function writeProjectFile(name: string, serialized: string): Promise<void> {
  const dir = projectsDir();
  await fs.promises.mkdir(dir, { recursive: true });
  const content = fileContent(name, serialized);
  await withRetry(() => writeFileAtomic(path.join(dir, projectFileName(name)), content));
}

/** Déplace un fichier de projet dans projets/supprimes (jamais effacé). */
async function moveFileToDeleted(fileName: string): Promise<void> {
  const source = path.join(projectsDir(), fileName);
  if (!(await pathExists(source))) return;
  const targetDir = deletedDir();
  await fs.promises.mkdir(targetDir, { recursive: true });
  const base = fileName.toLowerCase().endsWith('.json') ? fileName.slice(0, fileName.length - 5) : fileName;
  const destination = path.join(targetDir, base + '--' + stamp() + '.json');
  await withRetry(() => fs.promises.rename(source, destination));
}

function track(task: Promise<void>): void {
  pending.add(task);
  const done = (): void => {
    pending.delete(task);
  };
  task.then(done, done);
}

/** File d'attente par projet : les opérations d'un même projet passent une par une. */
function enqueue(name: string, task: () => Promise<void>): Promise<void> {
  const previous = queues.get(name) ?? Promise.resolve();
  const run = previous.catch(() => undefined).then(task);
  queues.set(name, run);
  track(run);
  const cleanup = (): void => {
    if (queues.get(name) === run) queues.delete(name);
  };
  run.then(cleanup, cleanup);
  return run;
}

function enqueueWrite(name: string, serialized: string): Promise<void> {
  return enqueue(name, async () => {
    try {
      await writeProjectFile(name, serialized);
    } catch (error) {
      // Échec : le projet sera réécrit à la prochaine sauvegarde.
      const current = cache.get(name);
      if (current && current.serialized === serialized) current.serialized = '';
      throw error;
    }
  });
}

/** Enregistre l'ordre des projets s'il a changé (petite écriture de config.json). */
function rememberOrder(): void {
  const names = Array.from(cache.keys());
  const json = JSON.stringify(names);
  if (json === lastOrderJson) return;
  try {
    store.set('projectOrder', names);
    lastOrderJson = json;
  } catch (error) {
    console.error('[projets] ordre non enregistré :', error);
  }
}

/** Met de côté un fichier abîmé en le renommant (il n'est plus lu, rien n'est effacé). */
async function setAside(dir: string, fileName: string): Promise<void> {
  try {
    await withRetry(() =>
      fs.promises.rename(path.join(dir, fileName), path.join(dir, fileName + '.abime-' + stamp()))
    );
  } catch (error) {
    console.error('[projets] fichier abîmé non renommé :', fileName, error);
  }
}

async function readProjectFiles(dir: string, report: ProjectStorageReport): Promise<Map<string, FileEntry>> {
  const found = new Map<string, FileEntry>();
  const entries = await fs.promises.readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.json')) continue;

    // Une erreur de lecture (fichier retenu) arrête tout : on ne met jamais de
    // côté un fichier seulement parce qu'il n'a pas pu être lu.
    const text = await withRetry(() => fs.promises.readFile(path.join(dir, entry.name), 'utf-8'));
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }

    if (
      !isRecord(parsed) ||
      parsed.format !== FILE_FORMAT ||
      typeof parsed.name !== 'string' ||
      parsed.name === '' ||
      !('data' in parsed)
    ) {
      report.damaged.push(entry.name);
      await setAside(dir, entry.name);
      continue;
    }

    const name = parsed.name;
    const existing = found.get(name);
    if (existing && existing.fileName === projectFileName(name)) {
      console.error('[projets] fichier en double ignoré :', entry.name);
      continue;
    }

    found.set(name, { data: parsed.data, serialized: JSON.stringify(parsed.data), fileName: entry.name });
  }

  return found;
}

/** Écrit un projet, puis le relit et le compare. Renvoie les données relues. */
async function verifiedWrite(dir: string, name: string, serialized: string): Promise<unknown> {
  await writeProjectFile(name, serialized);
  const text = await withRetry(() => fs.promises.readFile(path.join(dir, projectFileName(name)), 'utf-8'));
  const parsed: unknown = JSON.parse(text);
  if (!isRecord(parsed) || parsed.name !== name || JSON.stringify(parsed.data) !== serialized) {
    throw new Error('Projet mal recopié : ' + name);
  }
  return parsed.data;
}

async function transferFromConfig(
  dir: string,
  legacy: Record<string, unknown>,
  found: Map<string, FileEntry>,
  alreadyMigrated: boolean,
  report: ProjectStorageReport
): Promise<void> {
  const legacyNames = Object.keys(legacy);

  if (legacyNames.length > 0) {
    // Copie complète de config.json, relue et vérifiée (faite une seule fois).
    const configPath = store.path;
    const copyPath = path.join(path.dirname(configPath), CONFIG_COPY_NAME);

    if (!(await pathExists(copyPath))) {
      const original = await withRetry(() => fs.promises.readFile(configPath, 'utf-8'));
      await withRetry(() => writeFileAtomic(copyPath, original));
      const reread = await withRetry(() => fs.promises.readFile(copyPath, 'utf-8'));
      if (reread !== original) {
 throw new Error('Copie de config.json incorrecte');
      }
    }
  }

  if (!alreadyMigrated) {
    // Fichiers laissés par un transfert interrompu, pour des projets qui ne sont
    // plus dans config.json : déplacés dans supprimes, jamais effacés.
    for (const [name, entry] of Array.from(found.entries())) {
      if (!Object.prototype.hasOwnProperty.call(legacy, name)) {
        await moveFileToDeleted(entry.fileName);
        found.delete(name);
      }
    }
  }

  for (const name of legacyNames) {
    const value = legacy[name];
    const serialized = JSON.stringify(value === undefined ? null : value);
    const existing = found.get(name);
    const expectedFile = projectFileName(name);

    if (existing && existing.serialized === serialized && existing.fileName === expectedFile) {
      continue;
    }

    if (existing && (alreadyMigrated || existing.fileName !== expectedFile)) {
      // Autre version déjà rangée : gardée dans supprimes, jamais effacée.
      await moveFileToDeleted(existing.fileName);
    }

    const data = await verifiedWrite(dir, name, serialized);
    found.set(name, { data, serialized, fileName: expectedFile });
    report.transferred += 1;
  }
}

async function loadStorage(): Promise<ProjectStorageReport> {
  const report: ProjectStorageReport = { damaged: [], transferred: 0, legacy: false, unavailable: false };
  let alreadyMigrated = false;

  try {
    alreadyMigrated = store.get('projectFilesMigrated') === true;
    const dir = projectsDir();
    await fs.promises.mkdir(dir, { recursive: true });
    await removeStaleTempFiles(dir);

    const found = await readProjectFiles(dir, report);
    const stored: unknown = store.get('projects');
    const legacy: Record<string, unknown> = isRecord(stored) ? stored : {};
    const legacyNames = Object.keys(legacy);
    const storedOrder: unknown = store.get('projectOrder');
    const previousOrder: string[] = Array.isArray(storedOrder)
      ? storedOrder.filter((item): item is string => typeof item === 'string')
      : [];
    const mustTransfer = !alreadyMigrated || legacyNames.length > 0;

    if (mustTransfer) {
      await transferFromConfig(dir, legacy, found, alreadyMigrated, report);
    }

    let wanted: string[] = previousOrder;
    if (mustTransfer) {
      wanted = alreadyMigrated ? previousOrder.concat(legacyNames) : legacyNames;
    }

    const next = new Map<string, CachedProject>();
    for (const name of wanted) {
      const entry = found.get(name);
      if (entry && !next.has(name)) next.set(name, { data: entry.data, serialized: entry.serialized });
    }
    const others = Array.from(found.keys())
      .filter((name) => !next.has(name))
      .sort((a, b) => a.localeCompare(b));
    for (const name of others) {
      const entry = found.get(name);
      if (entry) next.set(name, { data: entry.data, serialized: entry.serialized });
    }
    const order = Array.from(next.keys());

    if (mustTransfer) {
      // Une seule écriture : marqueur, ordre et retrait des projets de config.json.
      store.set({ projectFilesMigrated: true, projectOrder: order, projects: {} });
      console.info('[projets] transfert terminé :', report.transferred, 'projet(s) recopié(s)');
    }

    cache = next;
    lastOrderJson = JSON.stringify(mustTransfer ? order : previousOrder);
    rememberOrder();
  } catch (error) {
    console.error('[projets] rangement en fichiers indisponible, ancien rangement conservé :', error);
    legacyMode = true;
    report.legacy = true;
    report.unavailable = alreadyMigrated;
  }

  return report;
}

/** Prépare le rangement (une seule fois). Ne rejette jamais. */
export function startProjectStorage(): Promise<ProjectStorageReport> {
  if (!startPromise) startPromise = loadStorage();
  return startPromise;
}

export async function getAllProjects(): Promise<ProjectsMap> {
  await startProjectStorage();

  if (legacyMode) {
    return store.get('projects') || {};
  }

  const result: ProjectsMap = {};
  for (const [name, entry] of cache) {
    result[name] = entry.data as ProjectData;
  }
  return result;
}

/**
 * Enregistre la liste complète des projets : seuls les projets modifiés sont
 * réécrits ; un projet absent de la liste est déplacé dans supprimes, après
 * l'écriture des autres (renommage : le nouveau d'abord).
 */
export async function saveAllProjects(input: unknown): Promise<void> {
  await startProjectStorage();

  if (!isRecord(input)) {
    throw new Error(mainMessage('persistProjectsDataInvalid'));
  }

  if (legacyMode) {
    store.set('projects', input as ProjectsMap);
    return;
  }

  const nextCache = new Map<string, CachedProject>();
  const writes: Promise<void>[] = [];

  for (const name of Object.keys(input)) {
    const value = input[name] === undefined ? null : input[name];
    const serialized = JSON.stringify(value);
    const previous = cache.get(name);
    nextCache.set(name, { data: value, serialized });
    if (!previous || previous.serialized !== serialized) {
      writes.push(enqueueWrite(name, serialized));
    }
  }

  const removed = Array.from(cache.keys()).filter((name) => !nextCache.has(name));
  cache = nextCache;
  rememberOrder();

  const writesDone = Promise.allSettled(writes);
  const moves = removed.map((name) =>
    enqueue(name, async () => {
      const results = await writesDone;
      if (results.some((result) => result.status === 'rejected')) {
        throw new Error('Projet non déplacé : ' + name);
      }
      await moveFileToDeleted(projectFileName(name));
    })
  );

  const outcomes = await Promise.allSettled(writes.concat(moves));
  const failure = outcomes.find(
    (result): result is PromiseRejectedResult => result.status === 'rejected'
  );
  if (failure) {
    throw failure.reason;
  }
}

function withChapter(project: ProjectData, chapterName: string, html: string): ProjectData {
  const chapters = project.chapters && typeof project.chapters === 'object' ? project.chapters : {};
  return { ...project, chapters: { ...chapters, [chapterName]: html } };
}

/** Enregistre un seul chapitre : seul le fichier de son projet est réécrit. */
export async function saveProjectChapter(projectName: string, chapterName: string, html: string): Promise<void> {
  await startProjectStorage();

  if (legacyMode) {
    const projects = store.get('projects') || {};
    const project = projects[projectName];
    if (!project) {
      throw new Error(mainMessage('persistProjectNotFound', { name: String(projectName) }));
    }
    store.set('projects', { ...projects, [projectName]: withChapter(project, chapterName, html) });
    return;
  }

  const current = cache.get(projectName);
  if (!current || !isRecord(current.data)) {
    throw new Error(mainMessage('persistProjectNotFound', { name: String(projectName) }));
  }

  const data = withChapter(current.data as unknown as ProjectData, chapterName, html);
  const serialized = JSON.stringify(data);
  const unchanged = serialized === current.serialized;
  cache.set(projectName, { data, serialized });

  if (unchanged) return;

  await enqueueWrite(projectName, serialized);
}

/** Vrai tant qu'une écriture ou un déplacement de projet est en cours. */
export function hasPendingProjectWrites(): boolean {
  return pending.size > 0;
}

/** Attend la fin des écritures en cours (au plus timeoutMs). Ne rejette jamais. */
export async function waitForProjectWrites(timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;

  while (pending.size > 0) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      console.error('[projets] écritures encore en cours après', timeoutMs, 'ms');
      return;
    }
    const timer = delay(remaining);
    await Promise.race([Promise.allSettled(Array.from(pending)).then(() => undefined), timer.promise]);
    timer.cancel();
  }
}
