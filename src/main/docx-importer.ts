// src/main/docx-importer.ts
// Lot T4e : le traitement est dans src/shared/docx-importer.ts (sans Node.js).
// Ici : acces au disque pour Electron.
import fs from "node:fs";
import path from "node:path";
import { importDocxBytes } from "../shared/docx-importer";
import type { ImportedProject } from "../shared/types";
import { mainMessage } from "./main-texts";

export { importDocxBytes };

export async function importDocxProject(filePath: string): Promise<ImportedProject> {
  if (typeof filePath !== "string" || path.extname(filePath).toLowerCase() !== ".docx") {
    throw new Error(mainMessage("importDocxInvalid"));
  }

  let fileData: Buffer;
  try {
    fileData = await fs.promises.readFile(filePath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      throw new Error(mainMessage("importDocxNotFound"));
    }
    throw new Error(mainMessage("importDocxOpenFailed"));
  }

  return importDocxBytes(fileData, filePath);
}
