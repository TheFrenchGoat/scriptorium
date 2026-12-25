// tests/e2e/plan-livre.spec.ts
// Grille d'intrigue (onglet Plan de l'Atelier) : colonne, cases, resume,
// ordre des chapitres et ouverture d un chapitre.
import { expect, test } from "@playwright/test";
import { launchApp } from "./app";
import { novelConfigChapters, openProject } from "./projet";

interface Saved {
  projects: Record<string, {
    chapters: Record<string, string>;
    plotColumns?: { id: string; name: string }[];
    chapterMeta?: Record<string, { summary?: string; when?: string; plot?: Record<string, string> }>;
  }>;
}

test("grille d intrigue : colonne, resume, ordre et ouverture", async () => {
  const name = "Essai plan";
  const app = await launchApp(novelConfigChapters(name, [["Un", ["Premier texte."]], ["Deux", ["Second texte ici."]]]));
  let closed = false;
  try {
    const page = app.page;
    await openProject(page, name);
    await page.locator("#btnBookPlan").click();
    const rows = page.locator(".plot-table tbody tr");
    await expect(rows).toHaveCount(2);
    await expect(rows.first().locator(".plot-words")).toContainText("2 mots");
    await page.locator(".plot-add").click();
    await page.locator(".plot-name").fill("Mystere");
    await page.locator(".plot-name").press("Enter");
    await rows.first().locator("textarea.plot-cell-when").fill("Printemps");
    await rows.first().locator("textarea.plot-cell-summary").fill("Le depart");
    await rows.first().locator("textarea.plot-cell").last().fill("Premier indice");
    await rows.first().locator("textarea.plot-cell").last().press("Tab");
    // Un long resume agrandit la ligne : toutes ses zones de texte suivent.
    await rows.first().locator("textarea.plot-cell-summary").fill("Une ligne\n".repeat(12));
    const heights = await rows.first().locator("textarea.plot-cell").evaluateAll((cells) => cells.map((cell) => Math.round(cell.getBoundingClientRect().height)));
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1);
    expect(heights[0]).toBeGreaterThan(150);
    await rows.first().locator("textarea.plot-cell-summary").fill("Le depart");
    await rows.first().locator("textarea.plot-cell-summary").press("Tab");
    await rows.first().locator(".plot-down").click();
    await expect(rows.first().locator(".plot-title")).toHaveText("Deux");
    await expect(rows.nth(1).locator("textarea.plot-cell-summary")).toHaveValue("Le depart");
    await rows.first().locator(".plot-title").click();
    await expect(page.locator(".plot")).toHaveCount(0);
    await expect(page.locator("#editor")).toContainText("Second texte ici.");
    closed = true;
    const saved = (await app.closeAndRead()) as Saved;
    const project = saved.projects[name];
    const column = project?.plotColumns?.[0];
    expect(Object.keys(project?.chapters ?? {})).toEqual(["Deux", "Un"]);
    expect(column?.name).toBe("Mystere");
    expect(project?.chapterMeta?.["Un"]?.summary).toBe("Le depart");
    expect(project?.chapterMeta?.["Un"]?.when).toBe("Printemps");
    expect(project?.chapterMeta?.["Un"]?.plot?.[column?.id ?? ""]).toBe("Premier indice");
  } finally {
    if (!closed) await app.close();
  }
});
