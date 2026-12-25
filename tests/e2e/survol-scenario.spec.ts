// tests/e2e/survol-scenario.spec.ts
// Survol des commentaires d un scenario long : la bulle s affiche, suit les
// modifications du texte, et le survol reste leger.
import { expect, test } from "@playwright/test";
import { launchApp } from "./app";

test("survol des commentaires de scenario : bulle et cout", async () => {
  const name = "Essai survol";
  const scene = "scene-survol";
  const elements = Array.from({ length: 600 }, (_, i) => ({
    id: "el-" + i,
    type: "action",
    html: "Repere " + i + " fin. La pluie tombe sur le port pendant que les marins rentrent lentement au quai."
  }));
  const comments = Array.from({ length: 40 }, (_, i) => ({
    id: "c" + String(i).padStart(8, "0"),
    text: "Note " + i,
    excerpt: "Repere " + (i === 0 ? 0 : 559 + i) + " fin.",
    created: 1
  }));
  const app = await launchApp({
    language: "fr",
    currentProject: null,
    projects: {
      [name]: {
        projectType: "screenplay", chapters: {}, world: {}, writingSessions: [], goals: [],
        chapterComments: { [scene]: comments },
        screenplay: {
          version: 1,
   settings: { conventionLanguage: "fr", pageFormat: "a4", showSceneNumbersInExport: true, boldSceneHeadings: false, enableShotElement: false },
          titlePage: { enabled: false, title: "", authors: "", contact: "", version: "", date: "", sourceNote: "" },
   scenes: [{ id: scene, workingTitle: "Port", heading: { id: "h-port", type: "scene-heading", mode: "structured", interiorExterior: "EXT.", location: "PORT", timeOfDay: "JOUR", customInteriorExterior: "" }, elements }]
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

    const first = page.locator('[data-screenplay-element-id="el-0"]').first();
    await expect(first).toBeVisible({ timeout: 30000 });
    const where = () => first.evaluate((element) => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode() as Text | null;
      while (node && !node.data.includes("Repere")) node = walker.nextNode() as Text | null;
      const range = document.createRange();
      const at = node?.data.indexOf("Repere") ?? 0;
      range.setStart(node as Text, at);
      range.setEnd(node as Text, at + 6);
      const rect = range.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    });
    await page.waitForTimeout(1500);
    await first.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    const start = await where();
    await page.mouse.move(start.x, start.y);
    await expect(page.locator(".comment-bubble-text")).toHaveText("Note 0");

    // Cout de 100 mouvements de souris sur un passage non commente.
    const spent = await page.evaluate(() => {
      const target = document.querySelector('[data-screenplay-element-id="el-1"]') as HTMLElement;
      const rect = target.getBoundingClientRect();
      const start = Date.now();
      for (let i = 0; i < 100; i += 1) {
        target.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, clientX: rect.left + 5 + i, clientY: rect.top + 8 }));
      }
      return Date.now() - start;
    });
    console.log("100 mouvements : " + spent.toFixed(0) + " ms");

    // Apres une modification du texte, la bulle suit toujours le passage.
    await first.click();
    await page.keyboard.press("Home");
    await page.keyboard.type("Ajout. ");
    await page.waitForTimeout(1200);
    await page.mouse.move(5, 5);
    const moved = await where();
    await page.mouse.move(moved.x, moved.y);
    await expect(page.locator(".comment-bubble-text")).toHaveText("Note 0");
    expect(spent).toBeLessThan(1000);
  } finally {
    await app.close();
  }
});
