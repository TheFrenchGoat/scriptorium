// tests/e2e/visite.spec.ts
// Visite guidee : premiere ouverture, parcours, et relance depuis l Aide.
import { expect, test } from "@playwright/test";
import { launchApp } from "./app";
import { novelConfigChapters, openProject } from "./projet";

test("visite guidee : toutes les bulles, puis plus rien, puis relance", async () => {
  const name = "Essai visite";
  const app = await launchApp(novelConfigChapters(name, [["Un", ["Texte."]]]));
  try {
    const page = app.page;
    await page.evaluate(() => window.localStorage.removeItem("scriptorium.tour.seen"));
    await openProject(page, name);
    const card = page.locator(".tour-card");
    await expect(card).toContainText("1 / 10");
    for (let step = 2; step <= 10; step += 1) {
      await card.locator(".tour-next").click();
      await expect(card).toContainText(step + " / 10");
    }
    await card.locator(".tour-next").click();
    await expect(card).toHaveCount(0);
    expect(await page.evaluate(() => window.localStorage.getItem("scriptorium.tour.seen"))).toBe("1");
    await page.evaluate(() => {
      window.localStorage.removeItem("scriptorium.tour.seen");
      window.dispatchEvent(new CustomEvent("scriptorium:tour"));
    });
    await card.locator(".tour-skip").click();
    await expect(card).toHaveCount(0);
  } finally {
    await app.close();
  }
});

test("visite de l Atelier : six bulles a la premiere ouverture, puis plus rien", async () => {
  const name = "Essai visite atelier";
  const app = await launchApp(novelConfigChapters(name, [["Un", ["Texte."]]]));
  try {
    const page = app.page;
    await openProject(page, name);
    await page.evaluate(() => window.localStorage.removeItem("scriptorium.tour.atelier.seen"));
    await page.locator("#btnBookPlan").click();
    const card = page.locator(".tour-card");
    await expect(card).toContainText("1 / 6");
    for (let step = 2; step <= 6; step += 1) {
      await card.locator(".tour-next").click();
      await expect(card).toContainText(step + " / 6");
    }
    await card.locator(".tour-next").click();
    await expect(card).toHaveCount(0);
    await page.locator(".wb-ws-close").click();
    await page.locator("#btnBookPlan").click();
    await page.waitForTimeout(1500);
    await expect(card).toHaveCount(0);
  } finally {
    await app.close();
  }
});
