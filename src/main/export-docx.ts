// src/main/export-docx.ts
// Lot T4e : le traitement est dans src/shared/export-docx.ts (sans Node.js).
// Ici : acces au disque pour Electron.
import fs from "node:fs";
import { buildExportDocxBytes } from "../shared/export-docx";
import type { ExportDocument } from "../shared/export-document";

export { buildExportDocxBytes };

export async function generateExportDocx(filePath: string, doc: ExportDocument): Promise<void> {
  await fs.promises.writeFile(filePath, await buildExportDocxBytes(doc));
}
