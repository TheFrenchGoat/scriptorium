// tests/e2e/licences-polices.spec.ts
// Polices livrees avec le logiciel, confidentialite et licences dans Credits.
import { expect, test } from "@playwright/test";
import { launchApp } from "./app";

test("polices locales, confidentialite et textes des licences", async () => {
  const app = await launchApp();
  try {
    const page = app.page;
    await page.evaluate(() => window.localStorage.setItem("scriptorium.whatsNew.lastSeenVersion", "999.0.0"));
    await page.reload();

    // Chaque police se charge sans aucune adresse Google.
    for (const font of ["Roboto", "Merriweather", "Lora", "Open Sans", "Montserrat"]) {
      const loaded = await page.evaluate(async (name) => (await document.fonts.load("16px '" + name + "'")).length, font);
      expect(loaded, font).toBeGreaterThan(0);
    }
    expect(await page.locator('link[href*="fonts.g"]').count()).toBe(0);

    await page.locator(".menu-header button").filter({ hasText: "Paramètres" }).click();
    await page.getByRole("tab", { name: /Crédits/ }).or(page.getByRole("button", { name: /^Crédits$/ })).first().click();
    await expect(page.getByText("Vos textes restent sur votre ordinateur.", { exact: false })).toBeVisible();
    for (const [label, expected] of [
      ["Lire la licence", "GNU GENERAL PUBLIC LICENSE"],
      ["Licences des composants", "Composants libres"],
      ["Licences du dictionnaire", "CC BY-SA"]
    ]) {
      await page.getByText(label, { exact: true }).click();
      await expect(page.locator("details[open] pre").last()).toContainText(expected);
    }
  } finally {
    await app.close();
  }
});
