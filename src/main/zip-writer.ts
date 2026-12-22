// src/main/zip-writer.ts
// Archives ZIP de la partie principale Electron.
// Lot T4 : l ecriture elle-meme est dans src/shared/zip-build.ts, utilisable
// aussi par l interface (version Tauri). Ici : compression zlib de Node (dans
// un fil separe, le processus principal n est pas bloque), calcul rapide du
// CRC et messages dans la langue choisie. Le resultat est identique, octet
// pour octet, a celui des versions precedentes.

import zlib from "node:zlib";
import { buildZipBytes } from "../shared/zip-build";
import { mainMessage } from "./main-texts";

export interface ZipEntry {
  // Chemin dans l archive, avec des barres obliques (ex. META-INF/manifest.xml).
  name: string;
  data: Uint8Array | string;
  // true : stocke sans compression (obligatoire pour mimetype).
  store?: boolean;
}

// Compresse sans bloquer le processus principal : zlib travaille dans un fil separe.
function deflateRawAsync(data: Uint8Array): Promise<Uint8Array> {
  return new Promise<Uint8Array>((resolve, reject) => {
    zlib.deflateRaw(data, { level: 9 }, (error, result) => {
      if (error) {
        reject(error);
      } else {
        resolve(result);
      }
    });
  });
}

// Calcul natif de zlib quand il existe (bien plus rapide) ; sinon, calcul par table.
const nativeCrc32: ((data: Uint8Array) => number) | undefined =
  typeof zlib.crc32 === "function" ? (data: Uint8Array) => zlib.crc32(data) >>> 0 : undefined;

// Construit une archive ZIP en memoire, fichiers dans l ordre donne.
export async function buildZip(entries: readonly ZipEntry[], date: Date = new Date()): Promise<Buffer> {
  const bytes = await buildZipBytes(entries, {
    deflateRaw: deflateRawAsync,
    crc32: nativeCrc32,
    date,
    messages: {
      tooManyFiles: mainMessage("zipTooManyFiles"),
      tooLarge: mainMessage("zipTooLarge")
    }
  });
  return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}
