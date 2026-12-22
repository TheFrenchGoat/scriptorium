// src/shared/zip-web.ts
// Lot T4e : archive ZIP avec la compression du navigateur (interface Tauri).
import { buildZipBytes, deflateRawWeb, type ZipBuildEntry } from "./zip-build";
import { mainMessage } from "./main-texts";

export type ZipFunction = (entries: readonly ZipBuildEntry[]) => Promise<Uint8Array>;

export function buildZipWeb(entries: readonly ZipBuildEntry[]): Promise<Uint8Array> {
  return buildZipBytes(entries, {
    deflateRaw: deflateRawWeb,
    date: new Date(),
    messages: {
      tooManyFiles: mainMessage("zipTooManyFiles"),
      tooLarge: mainMessage("zipTooLarge")
    }
  });
}
