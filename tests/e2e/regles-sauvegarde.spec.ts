// tests/e2e/regles-sauvegarde.spec.ts
// Lot T6 : regles des sauvegardes comparees aux valeurs relevees sur l ancienne version.
import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import * as nouveau from "../../src/shared/backup-rules";

interface Attendu {
  now: number;
  files: string[];
  removed: unknown;
  noms: { nom: string; fichier: unknown; version: unknown; sur: unknown }[];
}

test("Sauvegardes : memes regles que l ancienne version", () => {
  const file = path.join(__dirname, "regles-sauvegarde-attendu.json");
  const attendu = JSON.parse(fs.readFileSync(file, "utf8")) as Attendu;
  expect(nouveau.selectRegularBackupsToRemove(attendu.files, attendu.now)).toEqual(attendu.removed);
  for (const cas of attendu.noms) {
    expect(nouveau.sanitizeForFilesystem(cas.nom)).toBe(cas.fichier);
    expect(nouveau.sanitizeVersionLabel(cas.nom)).toBe(cas.version);
    expect(nouveau.isSafeBackupFileName(cas.nom)).toBe(cas.sur);
  }
});
