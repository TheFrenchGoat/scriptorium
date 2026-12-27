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
    plannedChapters?: unknown[];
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
    await page.locator(".plot-add-line").click();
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
    // Chapitre prevu : prepare dans la grille, puis cree avec ses informations.
    await page.locator(".plot-add-planned").click();
    await page.locator(".plot-planned-title").fill("Trois");
    await rows.nth(2).locator("textarea.plot-cell-summary").fill("La trahison");
    await rows.nth(2).locator("textarea.plot-cell").last().fill("Aveu");
    await rows.nth(2).locator(".plot-create").click();
    // La creation ouvre le nouveau chapitre ; la grille se rouvre ensuite.
    await expect(page.locator(".plot")).toHaveCount(0);
    await page.locator("#btnBookPlan").click();
    await expect(page.locator(".plot-planned")).toHaveCount(0);
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(2).locator(".plot-title")).toHaveText("Trois");
    await expect(rows.nth(2).locator("textarea.plot-cell-summary")).toHaveValue("La trahison");
    // Une ligne prevue non creee est conservee.
    await page.locator(".plot-add-planned").click();
    await page.locator(".plot-planned-title").fill("Plus tard");
    await page.locator(".plot-planned-title").press("Enter");
    await rows.first().locator(".plot-title").click();
    await expect(page.locator(".plot")).toHaveCount(0);
    await expect(page.locator("#editor")).toContainText("Second texte ici.");
    closed = true;
    const saved = (await app.closeAndRead()) as Saved;
    const project = saved.projects[name];
    const column = project?.plotColumns?.[0];
    expect(Object.keys(project?.chapters ?? {})).toEqual(["Deux", "Un", "Trois"]);
    expect(project?.chapterMeta?.["Trois"]?.summary).toBe("La trahison");
    expect(project?.chapterMeta?.["Trois"]?.plot?.[column?.id ?? ""]).toBe("Aveu");
    expect(project?.plannedChapters).toHaveLength(1);
    expect(column?.name).toBe("Mystere");
    expect(project?.chapterMeta?.["Un"]?.summary).toBe("Le depart");
    expect(project?.chapterMeta?.["Un"]?.when).toBe("Printemps");
    expect(project?.chapterMeta?.["Un"]?.plot?.[column?.id ?? ""]).toBe("Premier indice");
  } finally {
    if (!closed) await app.close();
  }
});

test("grille d intrigue : creer une scene prevue", async () => {
  const name = "Essai scenario";
  const app = await launchApp({
    language: "fr",
    currentProject: null,
    projects: {
      [name]: {
        projectType: "screenplay", chapters: {}, world: {}, writingSessions: [], goals: [],
        screenplay: {
          version: 1,
   settings: { conventionLanguage: "fr", pageFormat: "a4", showSceneNumbersInExport: true, boldSceneHeadings: false, enableShotElement: false },
          titlePage: { enabled: false, title: "", authors: "", contact: "", version: "", date: "", sourceNote: "" },
   scenes: []
 }
      }
    }
  });
  try {
    const page = app.page;
    const card = page.locator('#projectsList [role="button"][aria-label="' + name + '"]');
    await expect(card).toBeVisible({ timeout: 30000 });
    await page.evaluate(() => window.localStorage.setItem("scriptorium.whatsNew.lastSeenVersion", "999.0.0"));
    await page.reload();
    await card.focus();
    await expect(async () => {
      if ((await page.locator("body.editor-page").count()) === 0) await card.press("Enter", { timeout: 2000 });
      await expect(page.locator("body")).toHaveClass(/editor-page/, { timeout: 5000 });
    }).toPass({ timeout: 40000 });
    await page.locator("#btnBookPlan").click();
    await page.locator(".plot-add-planned").click();
    await page.locator(".plot-planned-title").fill("Le quai");
    await page.locator(".plot-planned textarea.plot-cell-summary").fill("Ils se retrouvent");
    await page.locator(".plot-create").click();
    await expect(page.locator(".plot")).toHaveCount(0);
    await page.locator("#btnBookPlan").click();
    await expect(page.locator(".plot-planned")).toHaveCount(0);
    await expect(page.locator(".plot-table tbody tr")).toHaveCount(2);
    await expect(page.locator(".plot-title").nth(1)).toContainText(/le quai/i);
    await expect(page.locator("textarea.plot-cell-summary").nth(1)).toHaveValue("Ils se retrouvent");
  } finally {
    await app.close();
  }
});

test("grille d intrigue : coller un tableau, modele, colonnes masquees et vue compacte", async () => {
  const name = "Essai tableau";
  const app = await launchApp(novelConfigChapters(name, [["Un", ["Texte."]], ["Deux", ["Texte."]]]));
  let closed = false;
  try {
    const page = app.page;
    await openProject(page, name);
    await page.locator("#btnBookPlan").click();
    await page.locator(".plot-template").click();
    await expect(page.locator(".plot-name")).toHaveCount(5);
    const header = ["N°", "Temps", "Titre", "", "Intrigue", "Point clé", "Autre", "Note"];
    const lines = [
      ["1", "Octobre", "A", "", "Il chasse.", "Anneau", "Paysages", "Calme"],
      ["2", "Novembre", "B", "", "\"Il rentre,\ntard.\"", "Brigands", "", ""],
      ["3", "Mars", "La fuite", "", "Ils fuient.", "", "", "Sombre"],
      ["4", "", "", "", "", "", "", ""]
    ];
    await page.locator(".plot-paste").click();
    await page.locator(".plot-paste-input").fill([header, ...lines].map((line) => line.join("\t")).join("\n"));
    await expect(page.locator(".plot-paste-preview li")).toHaveCount(3);
    await page.locator(".plot-paste-confirm").click();
    const rows = page.locator(".plot-table tbody tr");
    await expect(rows).toHaveCount(3);
    await expect(page.locator(".plot-name:not(.plot-planned-title)")).toHaveCount(5);
    await expect(rows.nth(1).locator("textarea.plot-cell-summary")).toHaveValue("Il rentre,\ntard.");
    await expect(rows.nth(2).locator(".plot-planned-title")).toHaveValue("La fuite");
    // Le collage s annule d un coup, puis se refait.
    await page.locator(".plot-paste-undo").click();
    await expect(rows).toHaveCount(2);
    await expect(rows.first().locator("textarea.plot-cell-when")).toHaveValue("");
    await page.locator(".plot-paste").click();
    await page.locator(".plot-paste-input").fill([header, ...lines].map((line) => line.join("\t")).join("\n"));
    await page.locator(".plot-paste-confirm").click();
    await expect(rows).toHaveCount(3);
    const tall = (await rows.first().boundingBox())?.height ?? 0;
    await page.locator(".plot-compact").click();
    const small = (await rows.first().boundingBox())?.height ?? 0;
    expect(small).toBeLessThan(tall / 2);
    await page.locator(".plot-columns-toggle").click();
    await page.locator(".plot-choose label", { hasText: "Personnages" }).locator("input").uncheck();
    await expect(page.locator("td.plot-people")).toHaveCount(0);
    closed = true;
    const saved = (await app.closeAndRead()) as Saved;
    const project = saved.projects[name];
    expect(project?.chapterMeta?.["Un"]?.when).toBe("Octobre");
    expect(Object.values(project?.chapterMeta?.["Un"]?.plot ?? {}).sort()).toEqual(["Anneau", "Calme", "Paysages"]);
    expect(project?.plannedChapters).toHaveLength(1);
  } finally {
    if (!closed) await app.close();
  }
});

test("grille d intrigue : molette sur les titres et glisser avec le bouton du milieu", async () => {
  const name = "Essai defilement";
  const app = await launchApp(novelConfigChapters(name, [["Un", ["Texte."]]]));
  try {
    const page = app.page;
    await openProject(page, name);
    await page.locator("#btnBookPlan").click();
    await page.locator(".plot-template").click();
    const area = page.locator(".plot-scroll");
    const left = () => area.evaluate((element) => element.scrollLeft);
    await area.evaluate((element) => { element.scrollLeft = 0; });
    await page.locator(".plot-table thead th").nth(2).hover();
    await page.mouse.wheel(0, 300);
    await expect.poll(left).toBeGreaterThan(100);
    await area.evaluate((element) => { element.scrollLeft = 0; });
    const box = await page.locator("textarea.plot-cell-summary").boundingBox();
    const x = (box?.x ?? 0) + 100;
    const y = (box?.y ?? 0) + 20;
    await page.mouse.move(x, y);
    await page.mouse.down({ button: "middle" });
    await page.mouse.move(x - 200, y, { steps: 5 });
    await page.mouse.up({ button: "middle" });
    await expect.poll(left).toBeGreaterThan(100);
  } finally {
    await app.close();
  }
});
