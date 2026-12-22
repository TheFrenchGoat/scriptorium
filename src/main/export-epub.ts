// src/main/export-epub.ts
// Lot T4e : le traitement est dans src/shared/export-epub.ts (sans Node.js).
// Ici : acces au disque pour Electron.
import fs from "node:fs";
import { buildExportEpubBytes as buildShared, type EpubCover } from "../shared/export-epub";
import type { ExportDocument } from "../shared/export-document";
import type { EpubExportOptions, EpubExportResult } from "../shared/types";
import { buildZip } from "./zip-writer";

export { normalizeEpubExportOptions } from "../shared/export-epub";
export type { EpubCover };

// Taille maximale de l image de couverture (30 Mo).
const MAX_COVER_BYTES = 30 * 1024 * 1024;

// Image de couverture : JPEG ou PNG reconnus a leurs premiers octets.
async function readCover(coverPath: string): Promise<EpubCover | null> {
  if (coverPath === "") return null;
  try {
    const stat = await fs.promises.stat(coverPath);
    if (!stat.isFile() || stat.size === 0 || stat.size > MAX_COVER_BYTES) return null;
    const data = await fs.promises.readFile(coverPath);
    if (data.length > 8 && data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47) {
      return { href: "images/cover.png", data, mediaType: "image/png" };
    }
    if (data.length > 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
      return { href: "images/cover.jpg", data, mediaType: "image/jpeg" };
    }
    return null;
  } catch {
    return null;
  }
}

// Couverture en data URL, pour la vignette de la fenetre d export.
export async function readCoverDataUrl(coverPath: string): Promise<string | null> {
  const cover = await readCover(coverPath);
  if (!cover) return null;
  return "data:" + cover.mediaType + ";base64," + Buffer.from(cover.data).toString("base64");
}

export function buildExportEpubBytes(doc: ExportDocument, options: EpubExportOptions, cover: EpubCover | null): Promise<Uint8Array> {
  return buildShared(doc, options, cover, buildZip);
}

export async function generateExportEpub(filePath: string, doc: ExportDocument, options: EpubExportOptions): Promise<EpubExportResult> {
  const cover = await readCover(options.coverPath);
  const coverMissing = options.coverPath !== "" && cover === null;
  await fs.promises.writeFile(filePath, await buildExportEpubBytes(doc, options, cover));
  return { coverMissing };
}
