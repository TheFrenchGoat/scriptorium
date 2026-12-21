// tests/e2e-tauri/demarrage-tauri.spec.ts
// Lot T3 : la version Tauri demarre avec un dossier de donnees temporaire,
// Playwright pilote sa fenetre, et la memoire du navigateur reste dans ce
// dossier : un second lancement avec un autre dossier ne la voit pas.

import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../e2e/app";
import { invokeTauri, launchTauri } from "./app-tauri";

const KEY = "scriptorium.test.t3";

test("Tauri : demarrage, dossier de donnees temporaire et memoire isolee", async () => {
  test.setTimeout(150000);
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")) as { version: string };

  // 1. Premier lancement : fenetre, version, memoire du navigateur dans le dossier de test.
  const first = await launchTauri();
  try {
    const page = first.page;
    await expect(page).toHaveTitle("Scriptorium");
    await expect(page.locator("#root")).toHaveCount(1);
    expect(await invokeTauri(page, "app_version")).toBe(pkg.version);
    await page.evaluate((key) => window.localStorage.setItem(key, "ok"), KEY);
    expect(await page.evaluate((key) => window.localStorage.getItem(key), KEY)).toBe("ok");
    expect(fs.existsSync(path.join(first.dataDir, "webview"))).toBe(true);
  } finally {
    await first.close();
  }

  // 2. Second lancement, autre dossier : la valeur precedente est absente.
  const second = await launchTauri();
  try {
    expect(await second.page.evaluate((key) => window.localStorage.getItem(key), KEY)).toBeNull();
  } finally {
    await second.close();
  }
});
