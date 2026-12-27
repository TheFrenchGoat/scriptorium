// tests/e2e/fluidite-versions.spec.ts
// Beaucoup de versions gardees : l ouverture et la frappe restent fluides.
import { expect, test } from "@playwright/test";
import { launchApp } from "./app";
import { novelConfigChapters } from "./projet";

const VERSIONS = Number(process.env.NB_V ?? 10);

test("fluidite avec beaucoup de versions", async () => {
  test.setTimeout(240000);
  const name = "Essai versions";
  const text = Array.from({ length: 150 }, (_, i) => "Le soir " + i + ", il regarde le port pendant que les marins rentrent lentement au quai, sans dire un mot.");
  const chapters: [string, string[]][] = Array.from({ length: 30 }, (_, c) => ["Chapitre " + (c + 1), text]);
  const html = text.map((line) => "<p>" + line + "</p>").join("");
  const chapterVersions = Object.fromEntries(chapters.map(([chapter], c) => [chapter,
    Array.from({ length: VERSIONS }, (_, v) => ({ id: "vtest" + c + "x" + v, name: "V" + v, created: 1, html }))]));
  const app = await launchApp(novelConfigChapters(name, chapters, { chapterVersions }));
  try {
    const page = app.page;
    const card = page.locator('#projectsList [role="button"][aria-label="' + name + '"]');
    await expect(card).toBeVisible({ timeout: 90000 });
    await page.evaluate(() => window.localStorage.setItem("scriptorium.whatsNew.lastSeenVersion", "999.0.0"));
    await page.reload();
    await card.focus();
    const opened = Date.now();
    await card.press("Enter");
    await expect(page.locator("#editor p").first()).toBeVisible({ timeout: 120000 });
    const opening = Date.now() - opened;
    await page.waitForTimeout(5000);
    await page.evaluate(() => {
      const w = window as unknown as { longs: number[]; keys: number[] };
      w.longs = [];
      w.keys = [];
      new PerformanceObserver((list) => list.getEntries().forEach((e) => w.longs.push(Math.round(e.duration)))).observe({ type: "longtask" });
      document.addEventListener("keydown", () => {
 const at = Date.now();
 requestAnimationFrame(() => setTimeout(() => w.keys.push(Date.now() - at), 0));
      }, true);
    });
    await page.locator("#editor p").nth(5).click();
    await page.keyboard.press("End");
    // Des pauses entre les mots : les enregistrements ont lieu pendant la frappe.
    for (const word of [" Il", " pleut", " encore", " sur", " la", " ville"]) {
      await page.keyboard.type(word, { delay: 60 });
      await page.waitForTimeout(1500);
    }
    await page.waitForTimeout(4000);
    const result = await page.evaluate(() => {
      const w = window as unknown as { longs: number[]; keys: number[] };
      const sorted = w.keys.slice().sort((a, b) => a - b);
      return { mediane: sorted[Math.floor(sorted.length / 2)], pire: sorted[sorted.length - 1], blocages: w.longs.length, plusLong: Math.max(0, ...w.longs) };
    });
    console.log("versions par chapitre : " + VERSIONS + ", ouverture " + opening + " ms, " + JSON.stringify(result));
    expect(result.mediane).toBeLessThan(100);
  } finally {
    await app.close();
  }
});
