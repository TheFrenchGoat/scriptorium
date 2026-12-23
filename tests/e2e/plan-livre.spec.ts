// tests/e2e/plan-livre.spec.ts
// Plan du livre : resume enregistre, ordre change, ouverture d un chapitre.
import { expect, test } from "@playwright/test";
import { launchApp } from "./app";
import { novelConfigChapters, openProject } from "./projet";

interface Saved {
  projects: Record<string, { chapters: Record<string, string>; chapterMeta?: Record<string, { summary?: string }> }>;
}

test("plan du livre : resume, ordre et ouverture", async () => {
  const name = "Essai plan";
  const app = await launchApp(novelConfigChapters(name, [["Un", ["Premier texte."]], ["Deux", ["Second texte ici."]]]));
  let closed = false;
  try {
    const page = app.page;
    await openProject(page, name);
    await page.locator("#btnBookPlan").click();
    const cards = page.locator(".book-plan-card");
    await expect(cards).toHaveCount(2);
    await expect(cards.first().locator(".book-plan-info")).toContainText("2 mots");
    await cards.first().locator("textarea.book-plan-summary").fill("Le depart");
    await cards.first().locator("textarea.book-plan-summary").press("Tab");
    await cards.first().locator(".book-plan-next").click();
    await expect(cards.first().locator(".book-plan-title")).toHaveText("Deux");
    await expect(cards.nth(1).locator("textarea.book-plan-summary")).toHaveValue("Le depart");
    await cards.first().locator(".book-plan-title").click();
    await expect(page.locator(".book-plan")).toHaveCount(0);
    await expect(page.locator("#editor")).toContainText("Second texte ici.");
    closed = true;
    const saved = (await app.closeAndRead()) as Saved;
    const project = saved.projects[name];
    expect(Object.keys(project?.chapters ?? {})).toEqual(["Deux", "Un"]);
    expect(project?.chapterMeta?.["Un"]?.summary).toBe("Le depart");
  } finally {
    if (!closed) await app.close();
  }
});
