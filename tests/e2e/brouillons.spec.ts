// tests/e2e/brouillons.spec.ts
// Versions d un chapitre et reserve de fragments.
import { expect, test } from "@playwright/test";
import { launchApp } from "./app";
import { novelConfigChapters, openProject } from "./projet";

interface Saved {
  projects: Record<string, {
    chapters: Record<string, string>;
    fragments?: { text: string }[];
    chapterVersions?: Record<string, { name: string; html?: string; auto?: boolean }[]>;
  }>;
}

test("versions : garder, comparer et restaurer ; reserve : retirer, annuler, inserer", async () => {
  const name = "Essai brouillons";
  const app = await launchApp(novelConfigChapters(name, [["Un", ["Premier paragraphe.", "Second paragraphe."]]]));
  let closed = false;
  try {
    const page = app.page;
    await openProject(page, name);
    const editor = page.locator("#editor");
    const panel = page.locator(".drafts-panel");
    await page.locator("#btnDrafts").click();
    await panel.locator(".drafts-name").fill("Avant");
    await panel.locator(".drafts-keep").click();
    await expect(panel.locator(".drafts-version")).toHaveCount(1);

    await editor.locator("p").first().click();
    await page.keyboard.press("End");
    await page.keyboard.type(" Ajout.");
    await panel.getByRole("button", { name: "Comparer" }).click();
    await expect(page.locator(".drafts-added")).toHaveText("Premier paragraphe. Ajout.");
    await expect(page.locator(".drafts-removed")).toHaveText("Premier paragraphe.");
    await page.keyboard.press("Escape");

    await panel.locator(".drafts-restore").click();
    await panel.locator(".drafts-restore").first().click();
    await expect(editor).not.toContainText("Ajout.");
    await expect(panel.locator(".drafts-version")).toHaveCount(2);

    // Reserve : retirer un passage, annuler, retirer de nouveau, inserer ailleurs.
    await panel.getByRole("tab", { name: /Réserve/ }).click();
    const select = () => editor.locator("p").nth(1).evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      (document.getElementById("editor") as HTMLElement).focus();
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
    });
    await select();
    await panel.locator(".drafts-take").click();
    await expect(editor).not.toContainText("Second paragraphe.");
    await expect(panel.locator(".drafts-fragment")).toHaveCount(1);
    await panel.locator(".drafts-undo").click();
    await expect(editor).toContainText("Second paragraphe.");
    await expect(panel.locator(".drafts-fragment")).toHaveCount(0);

    await select();
    await panel.locator(".drafts-take").click();
    await editor.locator("p").first().click();
    await page.keyboard.press("End");
    await panel.locator(".drafts-insert").click();
    await expect(editor.locator("p").first()).toContainText("Premier paragraphe.Second paragraphe.");
    await expect(panel.locator(".drafts-fragment")).toHaveCount(0);
    await panel.locator(".drafts-new").click();
    await panel.locator("textarea.drafts-text").fill("Une replique.");
    await panel.locator("textarea.drafts-text").blur();

    closed = true;
    const project = ((await app.closeAndRead()) as Saved).projects[name];
    expect(project?.fragments?.map((item) => item.text)).toEqual(["Une replique."]);
    expect(project?.chapterVersions?.["Un"]?.map((item) => [item.name, item.auto ?? false])).toEqual([["", true], ["Avant", false]]);
    expect(project?.chapters["Un"]).toContain("Premier paragraphe.Second paragraphe.");
  } finally {
    if (!closed) await app.close();
  }
});

test("scenario : restaurer une version et passer par la reserve", async () => {
  const name = "Essai brouillons scenario";
  const app = await launchApp({
    language: "fr", currentProject: null,
    projects: { [name]: {
      projectType: "screenplay", chapters: {}, world: {}, writingSessions: [], goals: [],
      screenplay: {
 version: 1,
 settings: { conventionLanguage: "fr", pageFormat: "a4", showSceneNumbersInExport: true, boldSceneHeadings: false, enableShotElement: false },
        titlePage: { enabled: false, title: "", authors: "", contact: "", version: "", date: "", sourceNote: "" },
        scenes: [{ id: "s1", workingTitle: "Port",
 heading: { id: "h1", type: "scene-heading", mode: "structured", interiorExterior: "EXT.", location: "PORT", timeOfDay: "JOUR", customInteriorExterior: "" },
 elements: [{ id: "e1", type: "action", html: "Le bateau arrive." }, { id: "e2", type: "action", html: "La pluie tombe." }] }]
      }
    } }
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
    if ((await page.locator(".screenplay-editor").count()) === 0) await page.locator("#chapterList .sidebar-item-label").first().click();
    const first = page.locator('[data-screenplay-element-id="e1"]').first();
    const second = page.locator('[data-screenplay-element-id="e2"]').first();
    await expect(first).toBeVisible({ timeout: 30000 });
    const panel = page.locator(".drafts-panel");
    await page.locator("#btnDrafts").click();
    await panel.locator(".drafts-keep").click();
    await first.click();
    await page.keyboard.press("End");
    await page.keyboard.type(" Il accoste.");
    await page.waitForTimeout(800);
    await panel.locator(".drafts-restore").click();
    await panel.locator(".drafts-restore").first().click();
    await expect(first).toHaveText("Le bateau arrive.");

    await panel.getByRole("tab", { name: /Réserve/ }).click();
    const select = () => second.evaluate((element) => {
      (element as HTMLElement).focus();
      const range = document.createRange();
      range.selectNodeContents(element);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
    });
    await select();
    await panel.locator(".drafts-take").click();
    await expect(second).toHaveText("");
    await panel.locator(".drafts-undo").click();
    await expect(second).toHaveText("La pluie tombe.");
    await expect(panel.locator(".drafts-fragment")).toHaveCount(0);
    await select();
    await panel.locator(".drafts-take").click();
    await first.click();
    await page.keyboard.press("End");
    await panel.locator(".drafts-insert").click();
    await expect(first).toContainText("Le bateau arrive.La pluie tombe.");
    await page.waitForTimeout(1500);
    const saved = (await app.closeAndRead()) as { projects: Record<string, { screenplay: { scenes: { elements: { html: string }[] }[] } }> };
    expect(saved.projects[name]?.screenplay.scenes[0]?.elements[0]?.html).toContain("La pluie tombe.");
  } finally {
    await app.close().catch(() => undefined);
  }
});

test("reserve : l italique est conserve", async () => {
  const name = "Essai italique";
  const app = await launchApp(novelConfigChapters(name, [["Un", [""]]], {
    chapters: { Un: "<p>Il n a <em>jamais</em> menti.</p><p>Fin.</p>" }
  }));
  try {
    const page = app.page;
    await openProject(page, name);
    const editor = page.locator("#editor");
    const panel = page.locator(".drafts-panel");
    await page.locator("#btnDrafts").click();
    await panel.getByRole("tab", { name: /Réserve/ }).click();
    await editor.locator("em").evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      (document.getElementById("editor") as HTMLElement).focus();
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
    });
    await panel.locator(".drafts-take").click();
    await expect(editor).not.toContainText("jamais");
    await editor.locator("p").nth(1).click();
    await page.keyboard.press("End");
    await panel.locator(".drafts-insert").click();
    const italic = editor.locator("p").nth(1).locator('em, i, [style*="italic"]');
    await expect(italic).toHaveText("jamais");
  } finally {
    await app.close();
  }
});
