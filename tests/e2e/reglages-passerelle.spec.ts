// tests/e2e/reglages-passerelle.spec.ts
// Lot 1.6.1 : les reglages de l interface sont recopies a la fermeture.
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { createDataDir, launchApp, removeDataDir } from "./app";

test("Passerelle 1.7 : reglages de l interface recopies dans un fichier", async () => {
  const dir = createDataDir();
  try {
    const launched = await launchApp(undefined, { dataDir: dir });
    try {
      await launched.page.locator("#btnImportProject").waitFor();
      await launched.page.evaluate(() => {
        window.localStorage.setItem("scriptorium.sidebarWidth", "321");
        window.localStorage.setItem("autre.cle", "x");
      });
    } finally {
      await launched.close();
    }
    const file = path.join(dir, "reglages-interface.json");
    const saved = JSON.parse(fs.readFileSync(file, "utf8")) as { format: number; values: Record<string, string> };
    expect(saved.format).toBe(1);
    expect(saved.values["scriptorium.sidebarWidth"]).toBe("321");
    expect(saved.values["autre.cle"]).toBeUndefined();
  } finally {
    removeDataDir(dir);
  }
});
