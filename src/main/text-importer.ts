// src/main/text-importer.ts
// Lot T4e : le traitement est dans src/shared/text-importer.ts (sans Node.js).
// Ici : acces au disque pour Electron.
import fs from "node:fs";
import { checkTextFileName, importTextBytes, MAX_FILE_BYTES } from "../shared/text-importer";
import type { ImportedProject } from "../shared/types";
import { mainMessage } from "./main-texts";

export { decodeTextFile, importTextBytes } from "../shared/text-importer";

export async function importTextProject(filePath: string, rejoinLines?: boolean): Promise<ImportedProject> {
  checkTextFileName(filePath);
  const stats = await fs.promises.stat(filePath);
  if (stats.size > MAX_FILE_BYTES) {
    throw new Error(mainMessage("importFileTooLarge"));
  }
  return importTextBytes(await fs.promises.readFile(filePath), filePath, rejoinLines);
}
