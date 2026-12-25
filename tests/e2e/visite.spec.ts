// tests/e2e/visite.spec.ts
// Visite guidee : premiere ouverture, parcours, et relance depuis l Aide.
import { expect, test } from "@playwright/test";
import { launchApp } from "./app";
import { novelConfigChapters, openProject } from "./projet";

test("visite guidee : cinq bulles, puis plus rien, puis relance", async () => {
  const name = "Essai visite";
  const app = await launchApp(novelConfigChapters(name, [["Un", ["Texte."]]]));
  try {
    const page = app.page;
    await page.evaluate(() => window.localStorage.removeItem("scriptorium.tour.seen"));
    await openProject(page, name);
    const card = page.locator(".tour-card");
    await expect(card).toContainText("1 / 5");
    for (let step = 2; step <= 5; step += 1) {
      await card.locator(".tour-next").click();
      await expect(card).toContainText(step + " / 5");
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
