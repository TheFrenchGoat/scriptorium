// tests/e2e-tauri/reglages-tauri.spec.ts
// Lot T11a : les reglages recopies par la 1.6.1 sont repris une fois.
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { createDataDir, removeDataDir } from "../e2e/app";
import { launchTauri } from "./app-tauri";

test("Tauri : reglages de la 1.6.1 repris, choix ulterieurs gardes", async () => {
  test.setTimeout(150000);
  const dir = createDataDir();
  try {
    const values = { "scriptorium.sidebarWidth": "333", "scriptorium.christmasSnow": "1", "autre.cle": "x" };
    fs.writeFileSync(path.join(dir, "reglages-interface.json"), JSON.stringify({ format: 1, values }), "utf8");
    const app = await launchTauri({ language: "fr" }, { dataDir: dir });
    try {
      const page = app.page;
      const read = (key: string) => page.evaluate((name) => window.localStorage.getItem(name), key);
      await expect.poll(() => read("scriptorium.sidebarWidth")).toBe("333");
      await expect.poll(() => read("scriptorium.christmasSnow")).toBe("1");
      expect(await read("autre.cle")).toBeNull();
      await page.evaluate(() => window.localStorage.setItem("scriptorium.sidebarWidth", "400"));
      await page.reload();
      await expect(page.locator("#btnImportProject")).toBeVisible({ timeout: 30000 });
      expect(await read("scriptorium.sidebarWidth")).toBe("400");
    } finally {
      await app.close();
    }
  } finally {
    removeDataDir(dir);
  }
});
