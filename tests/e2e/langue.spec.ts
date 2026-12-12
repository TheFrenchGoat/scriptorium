// tests/e2e/langue.spec.ts
// Correction 1.5.5 : le bouton Langue des Parametres (accueil) change la
// langue de l interface tout de suite, et le choix est enregistre.

import { expect, test, type Page } from "@playwright/test";
import { launchApp, readConfig } from "./app";
import { novelConfig } from "./projet";

const PROJECT = "Projet langue";
const WHATS_NEW_KEY = "scriptorium.whatsNew.lastSeenVersion";

function savedLanguage(config: unknown): string {
  const root = config as { language?: unknown } | null;
  return root && typeof root.language === "string" ? root.language : "";
}

// Accueil pret, sans la fenetre Nouveautes, puis Parametres sur Apparence.
async function openHomeSettings(page: Page): Promise<void> {
  const button = page.locator("#btnHomeSettings");
  await expect(button).toBeVisible({ timeout: 30000 });
  await page.evaluate((key) => window.localStorage.setItem(key, "999.0.0"), WHATS_NEW_KEY);
  await page.reload();
  await expect(button).toBeVisible({ timeout: 30000 });
  await button.click();
  const tab = page.locator("[data-tab=appearance]");
  if ((await tab.count()) > 0) await tab.first().click();
}

test("Langue : le bouton des Parametres change la langue tout de suite", async () => {
  const launched = await launchApp(novelConfig(PROJECT, "Chapitre 1", ["Bonjour."]));
  let closed = false;
  try {
    const page = launched.page;
    await openHomeSettings(page);
    const label = page.locator("label.wb-label").filter({ hasText: "Langu" }).first();
    await expect(label).toHaveText("Langue", { timeout: 15000 });
    const buttons = label.locator("xpath=..").locator(".settings-choice-btn");
    await expect(buttons).toHaveCount(2);

    // English : le texte change tout de suite et le choix est enregistre.
    await buttons.nth(1).click();
    await expect(label).toHaveText("Language");
    await expect.poll(() => savedLanguage(readConfig(launched.dataDir)), { timeout: 15000 }).toBe("en");

    // Retour au francais.
    await buttons.nth(0).click();
    await expect(label).toHaveText("Langue");
    await expect.poll(() => savedLanguage(readConfig(launched.dataDir)), { timeout: 15000 }).toBe("fr");

    // English de nouveau, garde a la fermeture.
    await buttons.nth(1).click();
    await expect(label).toHaveText("Language");

    closed = true;
    const config = await launched.closeAndRead();
    expect(savedLanguage(config)).toBe("en");
  } finally {
    if (!closed) await launched.close();
  }
});
