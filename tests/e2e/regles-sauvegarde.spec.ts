// tests/e2e/regles-sauvegarde.spec.ts
// Lot T6 : regles partagees identiques a la version Electron.
import { expect, test } from "@playwright/test";
import * as ancien from "../../src/main/backup-files";
import * as nouveau from "../../src/shared/backup-rules";

test("Sauvegardes : memes regles avec et sans Node.js", () => {
  const now = Date.parse("2026-12-20T12:00:00.000Z");
  const files: string[] = [];
  for (let i = 0; i < 300; i++) files.push(ancien.backupTimestamp(new Date(now - i * 5400000)) + ".json");
  expect(nouveau.selectRegularBackupsToRemove(files, now)).toEqual(ancien.selectRegularBackupsToRemove(files, now));
  const bs = String.fromCharCode(92);
  const noms = ["Mon roman", "a/b" + bs + "c:d*e?", "..", "fin. . .", "   ", "x.json", ".cache.json", "a/x.json", "a" + bs + "x.json", "C:x.json", "ok.json"];
  for (const nom of noms) {
    expect(nouveau.sanitizeForFilesystem(nom)).toBe(ancien.sanitizeForFilesystem(nom));
    expect(nouveau.sanitizeVersionLabel(nom)).toBe(ancien.sanitizeVersionLabel(nom));
    expect(nouveau.isSafeBackupFileName(nom)).toBe(ancien.isSafeBackupFileName(nom));
  }
});
