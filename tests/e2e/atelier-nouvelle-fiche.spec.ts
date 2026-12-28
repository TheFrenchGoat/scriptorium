import { expect, test } from "@playwright/test";
import { launchApp } from "./app";
import { novelConfigChapters } from "./projet";

test("atelier : nouvelle fiche, et une seule fois chaque partie par fiche", async () => {
  const name = "Sonde";
  const world = { Ana: { id: "Ana", name: "Ana", wbType: "character", content: { firstname: "Ana", background: "x" } }, Bob: { id: "Bob", name: "Bob", wbType: "character", content: {} } };
  // Fiches ouvertes depuis le volet, un onglet et l atelier.
  const app = await launchApp(novelConfigChapters(name, [["Chapitre 1", ["Ana marche."]]], { world, wbTimeline: [{ id: "e1", title: "Naissance", dateLabel: "An 1", sortKey: 1, itemIds: ["Ana"] }] }));
  try {
    const page = app.page;
    page.setDefaultTimeout(8000);
    const card = page.locator('#projectsList [role="button"][aria-label="' + name + '"]');
    await expect(card).toBeVisible({ timeout: 60000 });
    await page.evaluate(() => window.localStorage.setItem("scriptorium.whatsNew.lastSeenVersion", "999.0.0"));
    await page.reload();
    await card.focus();
    await card.press("Enter");
    await expect(page.locator("#editor p").first()).toBeVisible({ timeout: 60000 });
    const report = async (step: string): Promise<void> => {
      await page.waitForTimeout(400);
      const counts = await page.evaluate(() => {
 const sheets = [...document.querySelectorAll(".wb-container")].filter((el) => (el as HTMLElement).offsetParent);
        return sheets.map((el) => el.querySelectorAll(".wb-states").length + "/" + el.querySelectorAll("[id^=wbTimelineSection]").length);
      });
      expect(counts.length, step).toBeGreaterThan(0);
      for (const count of counts) expect(count, step).toBe("1/1");
    };
    await page.locator("#wbSectionBody").getByText("Ana", { exact: true }).first().click();
    await report("Ana");
    await page.getByRole("button", { name: "Toutes les fiches" }).click();
    await page.locator("#wbSectionBody").getByText("Bob", { exact: true }).first().click();
    await report("Bob");
    await page.locator("[data-sheet-tab=history]").first().click();
    await report("Histoire");
    await page.getByRole("button", { name: "Ouvrir en onglet" }).click(); await report("onglet+volet"); await page.locator("[data-sheet-tab=all]").first().click(); await report("tout"); await page.getByRole("button", { name: "Atelier" }).first().click();
    for (const who of ["Bob", "Ana", "Bob"]) {
      await page.locator(".wb-cards-overlay").getByText(who, { exact: true }).first().click();
      await report("atelier " + who);
    }
    await page.locator(".wb-cards-sheet-new").click();
    await page.locator(".wb-cards-new-name").fill("Zoe");
    await page.keyboard.press("Enter");
    await report("nouvelle");
    await expect(page.locator(".wb-cards-overlay").getByText("Zoe", { exact: true }).first()).toBeVisible();
    await expect(page.locator('[id^=wbNameInput_live]').first()).toHaveValue("Zoe");
  } finally {
    await app.close();
  }
});
