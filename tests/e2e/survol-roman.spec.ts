// tests/e2e/survol-roman.spec.ts
// Long roman : le survol (commentaires et noms de fiches) reste leger.
import { expect, test } from "@playwright/test";
import { launchApp } from "./app";
import { novelConfigChapters, openProject } from "./projet";

test("survol d un long roman : commentaire, fiche et cout", async () => {
  const name = "Essai survol roman";
  const html = Array.from({ length: 1500 }, (_, i) =>
    "<p>" + (i < 40 ? '<span data-comment-id="c' + String(i).padStart(8, "0") + '">Repere ' + i + "</span> " : "") +
    "Aldric regarde le port pendant que les marins rentrent lentement au quai.</p>"
  ).join("");
  const comments = Array.from({ length: 40 }, (_, i) => ({ id: "c" + String(i).padStart(8, "0"), text: "Note " + i, excerpt: "Repere " + i, created: 1 }));
  const app = await launchApp(novelConfigChapters(name, [["Un", [""]]], {
    chapters: { Un: html },
    chapterComments: { Un: comments },
    world: { aldric: { id: "aldric", name: "Aldric", wbType: "character", content: {} } }
  }));
  try {
    const page = app.page;
    await openProject(page, name);
    await expect(page.locator("#editor .wb-mention").first()).toBeVisible({ timeout: 30000 });
    await page.waitForTimeout(1500);

    // Cout de 100 mouvements, avec l'entree sur l'element (mouseover).
    const cost = (selector: string) => page.evaluate((query) => {
      const target = document.querySelector(query) as HTMLElement;
      const rect = target.getBoundingClientRect();
      const start = Date.now();
      for (let i = 0; i < 100; i += 1) {
 const init = { bubbles: true, clientX: rect.left + 2, clientY: rect.top + 5 };
        target.dispatchEvent(new MouseEvent("mouseover", init));
        target.dispatchEvent(new MouseEvent("mousemove", init));
      }
      return Date.now() - start;
    }, selector);
    const plain = await cost("#editor p:nth-of-type(50)");
    const mention = await cost("#editor .wb-mention");
    const comment = await cost("#editor [data-comment-id]");
    console.log("texte " + plain + " ms, fiche " + mention + " ms, commentaire " + comment + " ms");

    await page.mouse.move(5, 5);
    // La page finit de defiler avant de viser (le defilement ferme l'apercu).
    await page.locator("#editor .wb-mention").nth(45).scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.locator("#editor .wb-mention").nth(45).hover();
    await expect(page.locator(".wb-hover-name")).toHaveText(/aldric/i);
    await page.mouse.move(5, 5);
    await page.locator("#editor [data-comment-id]").first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.locator("#editor [data-comment-id]").first().hover();
    await expect(page.locator(".comment-bubble-text")).toHaveText("Note 0");
    expect(Math.max(plain, mention, comment)).toBeLessThan(1000);
  } finally {
    await app.close();
  }
});
