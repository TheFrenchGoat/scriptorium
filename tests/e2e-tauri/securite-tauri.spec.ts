// tests/e2e-tauri/securite-tauri.spec.ts
// Lot T11a : les scripts injectes sont bloques, les styles du texte restent.
import { expect, test } from "@playwright/test";
import { launchTauri } from "./app-tauri";

test("Tauri : protection de securite des pages", async () => {
  test.setTimeout(150000);
  const app = await launchTauri({ language: "fr" });
  try {
    const page = app.page;
    await expect(page.locator("#btnImportProject")).toBeVisible({ timeout: 30000 });
    const result = await page.evaluate(async () => {
      const script = document.createElement("script");
      script.textContent = "window.__injecte = 1";
      document.body.appendChild(script);
      const box = document.createElement("div");
      box.innerHTML = "<span style=\"color: rgb(1, 2, 3)\">x</span>";
      document.body.appendChild(box);
      await new Promise((resolve) => setTimeout(resolve, 200));
      const color = getComputedStyle(box.firstElementChild as Element).color;
      return { injected: "__injecte" in window, color };
    });
    expect(result).toEqual({ injected: false, color: "rgb(1, 2, 3)" });
  } finally {
    await app.close();
  }
});
