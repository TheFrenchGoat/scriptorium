// src/main/export-odt.ts
// Lot T4e : le traitement est dans src/shared/export-odt.ts (sans Node.js).
// Ici : acces au disque pour Electron.
import fs from "node:fs";
import { buildExportOdtBytes as buildShared } from "../shared/export-odt";
import type { ExportDocument } from "../shared/export-document";
import { buildZip } from "./zip-writer";

export function buildExportOdtBytes(doc: ExportDocument): Promise<Uint8Array> {
  return buildShared(doc, buildZip);
}

export async function generateExportOdt(filePath: string, doc: ExportDocument): Promise<void> {
  await fs.promises.writeFile(filePath, await buildExportOdtBytes(doc));
}
