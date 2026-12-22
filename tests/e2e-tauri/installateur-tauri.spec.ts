// tests/e2e-tauri/installateur-tauri.spec.ts
// Lot T11b : reglages de l installateur, sans rien installer.
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../e2e/app";

test("Tauri : installateur par utilisateur, donnees jamais supprimees", () => {
  const dossier = path.join(ROOT, "src-tauri");
  const conf = JSON.parse(fs.readFileSync(path.join(dossier, "tauri.conf.json"), "utf8")) as {
    bundle: { active: boolean; targets: string[]; windows: { nsis: { installMode: string; installerHooks: string } } };
  };
  expect(conf.bundle.active).toBe(true);
  expect(conf.bundle.targets).toEqual(["nsis"]);
  expect(conf.bundle.windows.nsis.installMode).toBe("currentUser");
  const script = fs.readFileSync(path.join(dossier, conf.bundle.windows.nsis.installerHooks), "utf8");
  expect(script).toContain("/S /KEEP_APP_DATA /currentuser");
  expect(script).not.toContain("delete-app-data");
  expect(script).not.toContain("APPDATA");
  expect(script).not.toContain("RMDir /r");
});
