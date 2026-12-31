// Dictionnaire : remplacer un mot du texte, accents et fautes, bouton Retour.
import { expect, test, type Page } from "@playwright/test";
import { typos } from "../../src/renderer/lib/dico-data";
import { matchCase } from "../../src/renderer/lib/dico-replace";
import { launchApp } from "./app";
import { diskParagraphs, novelConfig, openProject } from "./projet";

const PROJECT = "Projet remplacer";
const LINE = "Peur du noir. Il sentit l\u2019angoisse monter, puis la peur partit.";

test("Majuscules et comptage des fautes", () => {
  expect(matchCase("Peur", "effroi")).toBe("Effroi");
  expect(matchCase("PEUR", "effroi")).toBe("EFFROI");
  expect(matchCase("peur", "effroi")).toBe("effroi");
  expect(typos("maisson", "maison", 2)).toBe(1);
  expect(typos("miason", "maison", 2)).toBe(1);
  expect(typos("chat", "porte", 1)).toBe(2);
});

async function select(page: Page, start: number, end: number): Promise<void> {
  await page.evaluate(([from, to]) => {
    const editor = document.getElementById("editor") as HTMLElement;
    editor.focus();
    const text = editor.querySelector("p")?.firstChild as Text;
    window.getSelection()?.setBaseAndExtent(text, from, text, to);
  }, [start, end]);
}

test("Remplacer, annuler, accents, fautes et retour", async () => {
  test.setTimeout(180000);
  const launched = await launchApp(novelConfig(PROJECT, "Chapitre 1", [LINE]));
  try {
    const page = launched.page;
    const editor = await openProject(page, PROJECT);
    const panel = page.locator(".dico-panel");
    const input = panel.locator(".dico-form input");
    const results = panel.locator(".dico-results");
    const swap = (word: string) => panel.getByRole("button", { name: "Remplacer par : " + word, exact: true });
    const search = async (value: string): Promise<void> => {
      await input.fill(value);
      await input.press("Enter");
    };

    // Sans mot selectionne : pas de remplacement propose.
    await editor.click();
    await page.keyboard.press("Home");
    await page.keyboard.press("Control+d");
    await search("peur");
    await expect(results).toContainText("effroi", { timeout: 60000 });
    await expect(panel.locator(".dico-replace")).toHaveCount(0);
    await expect(panel.locator(".dico-back")).toHaveCount(0);

    // La majuscule du debut de phrase est gardee ; Ctrl+Z annule.
    await select(page, 0, 4);
    await expect(panel.locator(".dico-target")).toContainText("Peur");
    await swap("effroi").click();
    await expect(editor).toHaveText(LINE.replace("Peur", "Effroi"));
    await expect(panel.locator(".dico-target")).toContainText("Remplac\u00e9 par");
    await swap("frayeur").click();
    await expect(editor).toHaveText(LINE.replace("Peur", "Frayeur"));
    await page.keyboard.press("Control+z");
    await expect(editor).toHaveText(LINE.replace("Peur", "Effroi"));
    await page.keyboard.press("Control+z");
    await expect(editor).toHaveText(LINE);

    // Selection large : espace et l apostrophe restent en place.
    const at = LINE.indexOf("l\u2019angoisse");
    await select(page, at, at + "l\u2019angoisse ".length);
    await expect(panel.locator(".dico-target")).toContainText("\u00ab angoisse \u00bb");
    // Le mot retenu survit a une recherche dans le panneau.
    await search("peur");
    await search("anxi\u00e9t\u00e9");
    await expect(results).toContainText("Synonymes de anxi\u00e9t\u00e9");
    await swap("inqui\u00e9tude").click();
    const changed = LINE.replace("angoisse", "inqui\u00e9tude");
    await expect(editor).toHaveText(changed);
    await expect.poll(() => diskParagraphs(launched.dataDir, PROJECT, "Chapitre 1"), { timeout: 20000 }).toEqual([changed]);

    // Une phrase entiere n est pas un mot a remplacer.
    await select(page, 0, LINE.length);
    await expect(panel.locator(".dico-target")).toHaveCount(0);

    // Retour : mot precedent, puis le premier, puis plus rien.
    await panel.locator(".dico-back").click();
    await expect(input).toHaveValue("peur");
    await expect(results).toContainText("Synonymes de peur");
    await expect(panel.locator(".dico-back")).toHaveCount(0);

    // Accents oublies, petites fautes, mots voisins.
    await search("epouvante");
    await expect(panel.locator(".dico-fixed")).toContainText("\u00e9pouvante");
    await expect(results).toContainText("Synonymes de \u00e9pouvante");
    await search("maisson");
    const help = panel.locator(".dico-help");
    await expect(help).toContainText("Vouliez-vous dire");
    await help.getByRole("button", { name: "maison", exact: true }).click();
    await expect(results).toContainText("Synonymes de maison");
    await search("cote");
    await expect(help).toContainText("Voir aussi");
    await expect(help).toContainText("c\u00f4t\u00e9");
    await search("xqzwkj");
    await expect(results).toContainText("Aucun r\u00e9sultat");
    await expect(help).toHaveCount(0);

    // Clic droit sur un mot non selectionne : il devient le mot a remplacer.
    await page.evaluate(() => {
      const text = document.querySelector("#editor p")?.firstChild as Text;
      const range = document.createRange();
      range.setStart(text, 1);
      range.setEnd(text, 2);
      const box = range.getBoundingClientRect();
      window.getSelection()?.collapse(text, 0);
      (text.parentElement as HTMLElement).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 }));
      (window as unknown as { __scriptoriumDico: () => void }).__scriptoriumDico();
    });
    await expect(input).toHaveValue("Peur");
    await expect(panel.locator(".dico-target")).toContainText("Peur");
    await expect(swap("terreur")).toBeVisible();

    await panel.locator(".dico-close").click();
    expect(await page.evaluate(() => (CSS as unknown as { highlights: Map<string, unknown> }).highlights.has("scriptorium-dico-mot"))).toBe(false);
  } finally {
    await launched.close();
  }
});
