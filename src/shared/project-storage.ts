// src/shared/project-storage.ts
// Lot T5b : rangement des projets (un fichier par projet), sans Node.js.
// Meme comportement et memes fichiers que src/main/project-files.ts.
// L acces au disque et aux reglages est fourni par l appelant ; les chemins
// sont relatifs au dossier de donnees. Aucun fichier n est efface.

import { mainMessage } from "./main-texts";
import type { ProjectData, ProjectsMap } from "./types";

export interface ProjectDisk {
  // null si le fichier n existe pas.
  readText(path: string): Promise<string | null>;
  // Ecriture securisee (fichier complet ou inchange).
  writeText(path: string, content: string): Promise<void>;
  list(path: string): Promise<{ name: string; isFile: boolean }[]>;
  exists(path: string): Promise<boolean>;
  mkdir(path: string): Promise<void>;
  // Ne remplace jamais un fichier deja present.
  rename(from: string, to: string): Promise<void>;
}

export interface ProjectSettings {
  get(key: string): Promise<unknown>;
  // Toutes les valeurs sont enregistrees en une seule ecriture.
  set(values: Record<string, unknown>): Promise<void>;
}

export interface ProjectStorageReport {
  damaged: string[];
  transferred: number;
  legacy: boolean;
  unavailable: boolean;
}

const FILE_FORMAT = 1;
const PROJECTS_DIR = "projets";
const DELETED_DIR = "projets/supprimes";
const CONFIG_FILE = "config.json";
const CONFIG_COPY = "config.avant-1.5.4.json";

interface CachedProject {
  data: unknown;
  serialized: string;
}

interface FileEntry {
  data: unknown;
  serialized: string;
  fileName: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function trimDashes(text: string): string {
  let start = 0;
  let end = text.length;
  while (start < end && text.charAt(start) === "-") start += 1;
  while (end > start && text.charAt(end - 1) === "-") end -= 1;
  return text.slice(start, end);
}

// Nom simplifie du projet suivi d une empreinte SHA-256 du nom exact.
export async function projectFileName(name: string): Promise<string> {
  const simplified = name.normalize("NFD").replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase();
  const simple = trimDashes(trimDashes(simplified).slice(0, 40)) || "projet";
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(name));
  const hex = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return simple + "-" + hex.slice(0, 12) + ".json";
}

function stamp(): string {
  return new Date().toISOString().replace(/[:.]/g, "-") + "-" + Math.random().toString(36).slice(2, 6);
}

function fileContent(name: string, serialized: string): string {
  const quote = String.fromCharCode(34);
  const head = JSON.stringify({ format: FILE_FORMAT, name, savedAt: new Date().toISOString() });
  return head.slice(0, head.length - 1) + "," + quote + "data" + quote + ":" + serialized + "}";
}

function withChapter(project: ProjectData, chapterName: string, html: string): ProjectData {
  const chapters = project.chapters && typeof project.chapters === "object" ? project.chapters : {};
  return { ...project, chapters: { ...chapters, [chapterName]: html } };
}

export function createProjectStorage(disk: ProjectDisk, settings: ProjectSettings) {
  let cache = new Map<string, CachedProject>();
  let legacyMode = false;
  let lastOrderJson = "";
  let orderChain: Promise<void> = Promise.resolve();
  let startPromise: Promise<ProjectStorageReport> | null = null;
  const queues = new Map<string, Promise<void>>();
  const pending = new Set<Promise<void>>();

  async function writeProjectFile(name: string, serialized: string): Promise<void> {
    await disk.mkdir(PROJECTS_DIR);
    const path = PROJECTS_DIR + "/" + (await projectFileName(name));
    await disk.writeText(path, fileContent(name, serialized));
  }

  async function moveFileToDeleted(fileName: string): Promise<void> {
    const source = PROJECTS_DIR + "/" + fileName;
    if (!(await disk.exists(source))) return;
    await disk.mkdir(DELETED_DIR);
    const base = fileName.toLowerCase().endsWith(".json") ? fileName.slice(0, fileName.length - 5) : fileName;
    await disk.rename(source, DELETED_DIR + "/" + base + "--" + stamp() + ".json");
  }

  function track(task: Promise<void>): void {
    pending.add(task);
    const done = (): void => {
      pending.delete(task);
    };
    task.then(done, done);
  }

  // Les operations d un meme projet passent une par une.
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
        // Echec : le projet sera reecrit a la prochaine sauvegarde.
        const current = cache.get(name);
        if (current && current.serialized === serialized) current.serialized = "";
        throw error;
      }
    });
  }

  function rememberOrder(): Promise<void> {
    const names = Array.from(cache.keys());
    const json = JSON.stringify(names);
    if (json === lastOrderJson) return orderChain;
    lastOrderJson = json;
    orderChain = orderChain.then(async () => {
      try {
        await settings.set({ projectOrder: names });
      } catch (error) {
        lastOrderJson = "";
        console.error("[projets] ordre non enregistre :", error);
      }
    });
    track(orderChain);
    return orderChain;
  }

  async function setAside(fileName: string): Promise<void> {
    const path = PROJECTS_DIR + "/" + fileName;
    try {
      await disk.rename(path, path + ".abime-" + stamp());
    } catch (error) {
      console.error("[projets] fichier abime non renomme :", fileName, error);
    }
  }

  async function readProjectFiles(report: ProjectStorageReport): Promise<Map<string, FileEntry>> {
    const found = new Map<string, FileEntry>();
    for (const entry of await disk.list(PROJECTS_DIR)) {
      if (!entry.isFile || !entry.name.toLowerCase().endsWith(".json")) continue;
      // Une erreur de lecture arrete tout : on ne met jamais de cote un fichier illisible.
      const text = await disk.readText(PROJECTS_DIR + "/" + entry.name);
      if (text === null) throw new Error("Fichier disparu : " + entry.name);
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = null;
      }
      if (!isRecord(parsed) || parsed.format !== FILE_FORMAT || typeof parsed.name !== "string" || parsed.name === "" || !("data" in parsed)) {
        report.damaged.push(entry.name);
        await setAside(entry.name);
        continue;
      }
      const name = parsed.name;
      const existing = found.get(name);
      if (existing && existing.fileName === (await projectFileName(name))) {
        console.error("[projets] fichier en double ignore :", entry.name);
        continue;
      }
      found.set(name, { data: parsed.data, serialized: JSON.stringify(parsed.data), fileName: entry.name });
    }
    return found;
  }

  // Ecrit un projet, le relit et le compare.
  async function verifiedWrite(name: string, serialized: string): Promise<unknown> {
    await writeProjectFile(name, serialized);
    const text = await disk.readText(PROJECTS_DIR + "/" + (await projectFileName(name)));
    const parsed: unknown = text === null ? null : JSON.parse(text);
    if (!isRecord(parsed) || parsed.name !== name || JSON.stringify(parsed.data) !== serialized) {
      throw new Error("Projet mal recopie : " + name);
    }
    return parsed.data;
  }

  async function copyConfig(): Promise<void> {
    if (await disk.exists(CONFIG_COPY)) return;
    const original = await disk.readText(CONFIG_FILE);
    if (original === null) throw new Error("config.json introuvable");
    await disk.writeText(CONFIG_COPY, original);
    if ((await disk.readText(CONFIG_COPY)) !== original) {
      throw new Error("Copie de config.json incorrecte");
    }
  }

  async function transferFromConfig(legacy: Record<string, unknown>, found: Map<string, FileEntry>, alreadyMigrated: boolean, report: ProjectStorageReport): Promise<void> {
    const legacyNames = Object.keys(legacy);
    if (legacyNames.length > 0) await copyConfig();
    if (!alreadyMigrated) {
      // Restes d un transfert interrompu : deplaces dans supprimes.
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
      const expectedFile = await projectFileName(name);
      if (existing && existing.serialized === serialized && existing.fileName === expectedFile) continue;
      if (existing && (alreadyMigrated || existing.fileName !== expectedFile)) {
        await moveFileToDeleted(existing.fileName);
      }
      const data = await verifiedWrite(name, serialized);
      found.set(name, { data, serialized, fileName: expectedFile });
      report.transferred += 1;
    }
  }

  // Les fichiers temporaires (.tmp) restants ne sont jamais lus.
  async function loadStorage(): Promise<ProjectStorageReport> {
    const report: ProjectStorageReport = { damaged: [], transferred: 0, legacy: false, unavailable: false };
    let alreadyMigrated = false;
    try {
      alreadyMigrated = (await settings.get("projectFilesMigrated")) === true;
      await disk.mkdir(PROJECTS_DIR);
      const found = await readProjectFiles(report);
      const stored = await settings.get("projects");
      const legacy: Record<string, unknown> = isRecord(stored) ? stored : {};
      const legacyNames = Object.keys(legacy);
      const storedOrder = await settings.get("projectOrder");
      const previousOrder: string[] = Array.isArray(storedOrder) ? storedOrder.filter((item): item is string => typeof item === "string") : [];
      const mustTransfer = !alreadyMigrated || legacyNames.length > 0;
      if (mustTransfer) await transferFromConfig(legacy, found, alreadyMigrated, report);
      let wanted: string[] = previousOrder;
      if (mustTransfer) wanted = alreadyMigrated ? previousOrder.concat(legacyNames) : legacyNames;
      const next = new Map<string, CachedProject>();
      const others = Array.from(found.keys()).sort((a, b) => a.localeCompare(b));
      for (const name of wanted.concat(others)) {
        const entry = found.get(name);
        if (entry && !next.has(name)) next.set(name, { data: entry.data, serialized: entry.serialized });
      }
      const order = Array.from(next.keys());
      if (mustTransfer) {
        // Une seule ecriture : marqueur, ordre et retrait des projets de config.json.
        await settings.set({ projectFilesMigrated: true, projectOrder: order, projects: {} });
      }
      cache = next;
      lastOrderJson = JSON.stringify(mustTransfer ? order : previousOrder);
      await rememberOrder();
    } catch (error) {
      console.error("[projets] rangement en fichiers indisponible :", error);
      legacyMode = true;
      report.legacy = true;
      report.unavailable = alreadyMigrated;
    }
    return report;
  }

  function start(): Promise<ProjectStorageReport> {
    if (!startPromise) startPromise = loadStorage();
    return startPromise;
  }

  async function legacyProjects(): Promise<ProjectsMap> {
    const stored = await settings.get("projects");
    return (isRecord(stored) ? stored : {}) as ProjectsMap;
  }

  async function getAllProjects(): Promise<ProjectsMap> {
    await start();
    if (legacyMode) return legacyProjects();
    const result: ProjectsMap = {};
    for (const [name, entry] of cache) {
      result[name] = entry.data as ProjectData;
    }
    return result;
  }

  // Seuls les projets modifies sont reecrits ; un projet retire est deplace
  // dans supprimes, apres l ecriture des autres (renommage : le nouveau d abord).
  async function saveAllProjects(input: unknown): Promise<void> {
    await start();
    if (!isRecord(input)) throw new Error(mainMessage("persistProjectsDataInvalid"));
    if (legacyMode) {
      await settings.set({ projects: input });
      return;
    }
    const nextCache = new Map<string, CachedProject>();
    const writes: Promise<void>[] = [];
    for (const name of Object.keys(input)) {
      const value = input[name] === undefined ? null : input[name];
      const serialized = JSON.stringify(value);
      const previous = cache.get(name);
      nextCache.set(name, { data: value, serialized });
      if (!previous || previous.serialized !== serialized) writes.push(enqueueWrite(name, serialized));
    }
    const removed = Array.from(cache.keys()).filter((name) => !nextCache.has(name));
    cache = nextCache;
    const ordered = rememberOrder();
    const writesDone = Promise.allSettled(writes);
    const moves = removed.map((name) =>
      enqueue(name, async () => {
        const results = await writesDone;
        if (results.some((result) => result.status === "rejected")) {
          throw new Error("Projet non deplace : " + name);
        }
        await moveFileToDeleted(await projectFileName(name));
      })
    );
    const outcomes = await Promise.allSettled(writes.concat(moves));
    await ordered;
    const failure = outcomes.find((result): result is PromiseRejectedResult => result.status === "rejected");
    if (failure) throw failure.reason;
  }

  async function saveProjectChapter(projectName: string, chapterName: string, html: string): Promise<void> {
    await start();
    const missing = () => new Error(mainMessage("persistProjectNotFound", { name: String(projectName) }));
    if (legacyMode) {
      const projects = await legacyProjects();
      const project = projects[projectName];
      if (!project) throw missing();
      await settings.set({ projects: { ...projects, [projectName]: withChapter(project, chapterName, html) } });
      return;
    }
    const current = cache.get(projectName);
    if (!current || !isRecord(current.data)) throw missing();
    const data = withChapter(current.data as unknown as ProjectData, chapterName, html);
    const serialized = JSON.stringify(data);
    const unchanged = serialized === current.serialized;
    cache.set(projectName, { data, serialized });
    if (!unchanged) await enqueueWrite(projectName, serialized);
  }

  // Attend la fin des ecritures en cours (au plus timeoutMs).
  async function waitForWrites(timeoutMs: number): Promise<void> {
    const deadline = Date.now() + timeoutMs;
    while (pending.size > 0 && Date.now() < deadline) {
      let handle: ReturnType<typeof setTimeout> | undefined;
      const timer = new Promise<void>((resolve) => {
        handle = setTimeout(() => resolve(), deadline - Date.now());
      });
      await Promise.race([Promise.allSettled(Array.from(pending)).then(() => undefined), timer]);
      clearTimeout(handle);
    }
  }

  return {
    start,
    getAllProjects,
    saveAllProjects,
    saveProjectChapter,
    waitForWrites,
    hasPendingWrites: (): boolean => pending.size > 0
  };
}
