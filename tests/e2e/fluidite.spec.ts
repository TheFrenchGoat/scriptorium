// tests/e2e/fluidite.spec.ts
// Tres long chapitre : ouverture, frappe et travaux differes apres la frappe.
import { expect, test, type Page } from "@playwright/test";
import { launchApp } from "./app";
import { novelConfigChapters } from "./projet";

const PARAGRAPHS = Number(process.env.NB_P ?? 3000);

async function measureTyping(page: Page, target: ReturnType<Page["locator"]>): Promise<void> {
    await page.evaluate(() => {
      const w = window as unknown as { longs: number[]; keys: number[] };
      w.longs = [];
      w.keys = [];
      new PerformanceObserver((list) => list.getEntries().forEach((e) => w.longs.push(Math.round(e.duration)))).observe({ type: "longtask" });
      // Delai entre une touche et l image suivante.
      document.addEventListener("keydown", () => {
 const at = Date.now();
 requestAnimationFrame(() => setTimeout(() => w.keys.push(Date.now() - at), 0));
      }, true);
    });
    await target.click();
    await page.keyboard.press("End");
    await page.keyboard.type(" Il pleut encore sur la ville ce soir.", { delay: 60 });
    await page.waitForTimeout(6000);
    const result = await page.evaluate(() => {
      const w = window as unknown as { longs: number[]; keys: number[] };
      const sorted = w.keys.slice().sort((a, b) => a - b);
      return { touches: sorted.length, mediane: sorted[Math.floor(sorted.length / 2)], pire: sorted[sorted.length - 1], longs: w.longs };
    });
    console.log(JSON.stringify(result));

    expect(result.mediane).toBeLessThan(60);
}

test("fluidite d un tres long chapitre", async () => {
  test.setTimeout(240000);
  const name = "Essai long";
  const names = Array.from({ length: 40 }, (_, i) => "Perso" + String.fromCharCode(65 + (i % 26)) + (i > 25 ? "bis" : ""));
  const world = Object.fromEntries(names.map((n, i) => ["w" + i, { id: "w" + i, name: n, wbType: "character", content: {} }]));
  const text = (i: number): string => "Le soir, " + names[i % 40] + " regarde le port pendant que les marins rentrent lentement au quai, sans dire un mot de plus.";
  const chapter = Array.from({ length: PARAGRAPHS }, (_, i) => text(i));
  const chapters: [string, string[]][] = [["Un", chapter]];
  for (let c = 2; c <= 10; c += 1) chapters.push(["Chapitre " + c, chapter.slice(0, 300)]);
  const app = await launchApp(novelConfigChapters(name, chapters, { world }));
  try {
    const page = app.page;
    const card = page.locator('#projectsList [role="button"][aria-label="' + name + '"]');
    await expect(card).toBeVisible({ timeout: 60000 });
    await page.evaluate(() => window.localStorage.setItem("scriptorium.whatsNew.lastSeenVersion", "999.0.0"));
    await page.reload();
    await card.focus();
    const opened = Date.now();
    await card.press("Enter");
    await expect(page.locator("#editor p").first()).toBeVisible({ timeout: 120000 });
    console.log("ouverture : " + (Date.now() - opened) + " ms");
    await page.waitForTimeout(5000);

    if (process.env.REPETITIONS) {
      const asked = Date.now();
      await page.locator("#btnRepetitions").click();
      await expect(page.locator(".repetitions-word").first()).toBeVisible();
      console.log("repetitions : " + (Date.now() - asked) + " ms");
    }
    await measureTyping(page, page.locator("#editor p").nth(5));

    const switched = Date.now();
    await page.locator("#chapterList .sidebar-item-label").nth(1).click();
    await expect(page.locator("#editor p")).toHaveCount(300, { timeout: 60000 });
    console.log("changement de chapitre : " + (Date.now() - switched) + " ms");
  } finally {
    await app.close();
  }
});

test("fluidite d un tres long scenario", async () => {
  test.setTimeout(240000);
  const name = "Essai long scenario";
  const scenes = Array.from({ length: 150 }, (_, s) => ({
    id: "scene-" + s, workingTitle: "Scene " + s,
    heading: { id: "h-" + s, type: "scene-heading", mode: "structured", interiorExterior: "EXT.", location: "PORT", timeOfDay: "JOUR", customInteriorExterior: "" },
    elements: Array.from({ length: 25 }, (_, i) => ({ id: "el-" + s + "-" + i, type: "action", html: "La pluie tombe sur le port pendant que les marins rentrent lentement au quai." }))
  }));
  const app = await launchApp({
    language: "fr", currentProject: null,
    projects: { [name]: {
      projectType: "screenplay", chapters: {}, world: {}, writingSessions: [], goals: [],
      screenplay: {
 version: 1,
 settings: { conventionLanguage: "fr", pageFormat: "a4", showSceneNumbersInExport: true, boldSceneHeadings: false, enableShotElement: false },
        titlePage: { enabled: false, title: "", authors: "", contact: "", version: "", date: "", sourceNote: "" },
        scenes
      }
    } }
  });
  try {
    const page = app.page;
    const card = page.locator('#projectsList [role="button"][aria-label="' + name + '"]');
    await expect(card).toBeVisible({ timeout: 60000 });
    await page.evaluate(() => window.localStorage.setItem("scriptorium.whatsNew.lastSeenVersion", "999.0.0"));
    await page.reload();
    await card.focus();
    const opened = Date.now();
    await card.press("Enter");
    await expect(page.locator("body")).toHaveClass(/editor-page/, { timeout: 60000 });
    if ((await page.locator(".screenplay-editor").count()) === 0) await page.locator("#chapterList .sidebar-item-label").first().click();
    const target = page.locator('[data-screenplay-element-id="el-0-5"]').first();
    await expect(target).toBeVisible({ timeout: 120000 });
    console.log("ouverture du scenario : " + (Date.now() - opened) + " ms, paragraphes affiches : " + (await page.locator("[data-screenplay-element-id]").count()));
    await page.waitForTimeout(5000);
    await measureTyping(page, target);
  } finally {
    await app.close();
  }
});
