// Reprise au dernier endroit travaille.
import { expect, test } from "@playwright/test";
import { launchApp } from "./app";
import { novelConfig, openProject } from "./projet";

const NAME = "Essai reprise";

test("le chapitre se rouvre a l endroit du curseur", async () => {
  const paragraphs = Array.from({ length: 60 }, (_, i) => "Paragraphe " + String(i + 1) + " du texte.");
  const app = await launchApp(novelConfig(NAME, "Chapitre 1", paragraphs));
  try {
    const page = app.page;
    await openProject(page, NAME);
    await expect(page.locator("#editor")).toContainText("Paragraphe 40 du texte.");
    await page.evaluate(() => {
      const editor = document.getElementById("editor") as HTMLElement;
      const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node && !(node.textContent || "").includes("Paragraphe 40 du")) node = walker.nextNode();
      if (!node) throw new Error("paragraphe absent");
      editor.focus();
      window.getSelection()?.collapse(node, (node.textContent || "").indexOf("Paragraphe 40 du") + 5);
    });
    await expect.poll(() => page.evaluate(() => Object.keys(window.localStorage)
      .filter((key) => key.startsWith("scriptorium.resume."))
      .some((key) => Number(window.localStorage.getItem(key)) > 500))).toBe(true);
    await page.reload();
    await openProject(page, NAME);
    await expect.poll(() => page.evaluate(() => window.getSelection()?.anchorNode?.textContent || "")).toContain("Paragraphe 40 du");
    await expect(page.locator("#editor").getByText("Paragraphe 40 du texte.")).toBeInViewport();
  } finally {
    await app.close();
  }
});
