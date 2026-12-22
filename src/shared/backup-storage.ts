// src/shared/backup-storage.ts
// Lot T6 : sauvegardes et versions nommees sans Node.js, memes dossiers et
// meme format que la version Electron. Seules les anciennes sauvegardes
// automatiques (rotation) et les versions choisies par l auteur sont effacees.

import { backupKind, backupTime, backupTimestamp, isSafeBackupFileName, MAX_PRE_CONVERSION_BACKUPS, NAMED_SUFFIX, PRE_CONVERSION_SUFFIX, sanitizeForFilesystem, sanitizeVersionLabel, selectRegularBackupsToRemove } from "./backup-rules";
import { mainMessage } from "./main-texts";
import type { ProjectDisk } from "./project-storage";
import { sanitizeProjectData } from "./sanitize";
import type { BackupEntry, ProjectData } from "./types";

export interface BackupDisk extends ProjectDisk {
  deleteFile(path: string): Promise<void>;
  // Ne retire qu un dossier vide.
  removeDir(path: string): Promise<void>;
}

const ROOT = "backups";

function projectDir(projectName: string): string {
  return ROOT + "/" + sanitizeForFilesystem(projectName);
}

function isPreConversion(data: unknown): boolean {
  if (!data || typeof data !== "object") return false;
  const record = data as { wbFormat?: unknown; world?: unknown };
  const format = typeof record.wbFormat === "number" ? record.wbFormat : 1;
  if (format >= 2 || !record.world || typeof record.world !== "object") return false;
  return Object.keys(record.world).length > 0;
}

export function createBackupStorage(disk: BackupDisk) {
  let chain: Promise<unknown> = Promise.resolve();

  // Les operations passent une par une.
  function queue<T>(task: () => Promise<T>): Promise<T> {
    const run = chain.then(task, task);
    chain = run.catch(() => undefined);
    return run;
  }

  async function jsonFiles(dir: string): Promise<string[]> {
    return (await disk.list(dir)).filter((entry) => entry.isFile && entry.name.endsWith(".json")).map((entry) => entry.name);
  }

  async function rotate(dir: string): Promise<void> {
    const files = await jsonFiles(dir);
    const before = files.filter((name) => backupKind(name) === "pre-conversion").sort();
    const regular = files.filter((name) => backupKind(name) === "auto");
    const toRemove = selectRegularBackupsToRemove(regular, Date.now());
    const excess = before.length - MAX_PRE_CONVERSION_BACKUPS;
    if (excess > 0) toRemove.push(...before.slice(0, excess));
    for (const name of toRemove) {
      try {
        await disk.deleteFile(dir + "/" + name);
      } catch (error) {
        console.error("Ancienne sauvegarde non supprimee:", name, error);
      }
    }
  }

  async function readData(projectName: string, fileName: unknown): Promise<ProjectData> {
    if (!isSafeBackupFileName(fileName)) throw new Error(mainMessage("backupInvalidName"));
    const text = await queue(() => disk.readText(projectDir(projectName) + "/" + fileName));
    if (text === null) throw new Error(mainMessage("backupNotFound"));
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object") throw new Error(mainMessage("backupUnreadable"));
    return sanitizeProjectData((parsed as { projectData?: unknown }).projectData);
  }

  return {
    read: readData,

    async create(projectName: string, projectData: ProjectData): Promise<{ fileName: string }> {
      if (typeof projectName !== "string" || !projectData || typeof projectData !== "object") {
        throw new Error(mainMessage("backupDataInvalid"));
      }
      const dir = projectDir(projectName);
      const now = new Date();
      const fileName = backupTimestamp(now) + (isPreConversion(projectData) ? PRE_CONVERSION_SUFFIX : ".json");
      const content = JSON.stringify({ projectName, projectData, savedAt: now.toISOString() }, null, 2);
      await queue(async () => {
        await disk.writeText(dir + "/" + fileName, content);
        await rotate(dir);
      });
      return { fileName };
    },

    async createVersion(projectName: string, projectData: ProjectData, rawLabel: unknown): Promise<{ fileName: string }> {
      if (typeof projectName !== "string" || !projectData || typeof projectData !== "object") {
        throw new Error(mainMessage("backupVersionDataInvalid"));
      }
      const label = sanitizeVersionLabel(rawLabel);
      if (!label) throw new Error(mainMessage("backupVersionNameEmpty"));
      const now = new Date();
      const fileName = backupTimestamp(now) + NAMED_SUFFIX;
      const content = JSON.stringify({ projectName, projectData, savedAt: now.toISOString(), kind: "named", label }, null, 2);
      await queue(() => disk.writeText(projectDir(projectName) + "/" + fileName, content));
      return { fileName };
    },

    list(projectName: string): Promise<BackupEntry[]> {
      return queue(async () => {
        const dir = projectDir(projectName);
        const entries: BackupEntry[] = [];
        for (const fileName of await jsonFiles(dir)) {
          const kind = backupKind(fileName);
          const time = backupTime(fileName);
          let savedAt: string | null = time !== null ? new Date(time).toISOString() : null;
          let label = "";
          if (time === null || kind === "named") {
            try {
              const data = JSON.parse((await disk.readText(dir + "/" + fileName)) ?? "") as { savedAt?: unknown; label?: unknown };
              if (savedAt === null && typeof data.savedAt === "string") savedAt = data.savedAt;
              if (kind === "named") label = sanitizeVersionLabel(data.label);
            } catch {
              // Fichier illisible : date ou nom inconnu.
            }
          }
          const entry: BackupEntry = { fileName, savedAt, kind };
          if (label) entry.label = label;
          entries.push(entry);
        }
        const timeOf = (entry: BackupEntry): number => (entry.savedAt ? Date.parse(entry.savedAt) : Number.NaN);
        return entries.sort((a, b) => {
          const ta = timeOf(a);
          const tb = timeOf(b);
          if (Number.isNaN(ta) && Number.isNaN(tb)) return 0;
          if (Number.isNaN(ta)) return 1;
          if (Number.isNaN(tb)) return -1;
          return tb - ta;
        });
      });
    },

    deleteVersion(projectName: string, fileName: unknown): Promise<boolean> {
      return queue(async () => {
        if (!isSafeBackupFileName(fileName) || !fileName.endsWith(NAMED_SUFFIX)) {
          throw new Error(mainMessage("backupOnlyNamedVersionsDeletable"));
        }
        const path = projectDir(projectName) + "/" + fileName;
        if (!(await disk.exists(path))) return false;
        await disk.deleteFile(path);
        return true;
      });
    },

    // Les sauvegardes suivent le nouveau nom, sans jamais ecraser un fichier.
    renameProject(oldName: string, newName: string): Promise<boolean> {
      if (typeof oldName !== "string" || typeof newName !== "string" || !oldName.trim() || !newName.trim()) {
        return Promise.reject(new Error(mainMessage("backupProjectNamesInvalid")));
      }
      return queue(async () => {
        const oldDir = projectDir(oldName);
        const newDir = projectDir(newName);
        if (oldDir === newDir || !(await disk.exists(oldDir))) return true;
        if (oldDir.toLowerCase() === newDir.toLowerCase()) {
          // Seule la casse change : passage par un nom provisoire.
          const temporary = newDir + ".renommage-" + Date.now();
          await disk.rename(oldDir, temporary);
          await disk.rename(temporary, newDir);
          return true;
        }
        if (!(await disk.exists(newDir))) {
          await disk.rename(oldDir, newDir);
          return true;
        }
        for (const fileName of await jsonFiles(oldDir)) {
          if (await disk.exists(newDir + "/" + fileName)) continue;
          await disk.rename(oldDir + "/" + fileName, newDir + "/" + fileName);
        }
        try {
          await disk.removeDir(oldDir);
        } catch {
          // Dossier non vide : il reste, sans risque.
        }
        return true;
      });
    }
  };
}
