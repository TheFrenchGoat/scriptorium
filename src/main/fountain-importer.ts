// src/main/fountain-importer.ts
// Lot T4e : le traitement est dans src/shared/fountain-importer.ts (sans Node.js).
// Ici : acces au disque pour Electron.
import fs from "node:fs";
import { importFountainBytes, MAX_FILE_BYTES, type FountainImportResult } from "../shared/fountain-importer";
import { mainMessage } from "./main-texts";

export { importFountainBytes };
export type { FountainImportResult };

export async function importFountainProject(filePath: string): Promise<FountainImportResult> {
  if ((await fs.promises.stat(filePath)).size > MAX_FILE_BYTES) {
    throw new Error(mainMessage("importFileTooLarge"));
  }
  return importFountainBytes(await fs.promises.readFile(filePath), filePath);
}
