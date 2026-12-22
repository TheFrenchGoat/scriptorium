// src/main/odt-importer.ts
// Lot T4e : le traitement est dans src/shared/odt-importer.ts (sans Node.js).
// Ici : acces au disque pour Electron.
import fs from "node:fs";
import path from "node:path";
import { importOdtBytes } from "../shared/odt-importer";
import type { ImportedProject } from "../shared/types";
import { mainMessage } from "./main-texts";

export { importOdtBytes };

export async function importOdtProject(filePath: string): Promise<ImportedProject> {
  if (typeof filePath !== "string" || path.extname(filePath).toLowerCase() !== ".odt") {
    throw new Error(mainMessage("importOdtInvalid"));
  }

  let fileData: Buffer;
  try {
    fileData = await fs.promises.readFile(filePath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      throw new Error(mainMessage("importOdtNotFound"));
    }
    throw new Error(mainMessage("importOdtOpenFailed"));
  }

  return importOdtBytes(fileData, filePath);
}
