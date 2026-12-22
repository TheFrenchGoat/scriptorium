// src/main/export-screenplay.ts
// Lot T4e : le traitement est dans src/shared/export-screenplay.ts (sans Node.js).
// Ici : acces au disque pour Electron.
import fs from "node:fs";
import { buildScreenplayDocxBytes, buildScreenplayOdtBytes as buildSharedOdt } from "../shared/export-screenplay";
import type { ScreenplayExportDocument } from "../shared/screenplay-export";
import { buildZip } from "./zip-writer";

export { buildScreenplayDocxBytes };

export function buildScreenplayOdtBytes(doc: ScreenplayExportDocument): Promise<Uint8Array> {
  return buildSharedOdt(doc, buildZip);
}

export async function generateScreenplayDocx(filePath: string, doc: ScreenplayExportDocument): Promise<void> {
  await fs.promises.writeFile(filePath, await buildScreenplayDocxBytes(doc));
}

export async function generateScreenplayOdt(filePath: string, doc: ScreenplayExportDocument): Promise<void> {
  await fs.promises.writeFile(filePath, await buildScreenplayOdtBytes(doc));
}
