// Dictionnaire hors ligne : bouton, clic droit et recherches.
import { expect, test } from "@playwright/test";
import { launchApp } from "./app";
import { novelConfig, openProject } from "./projet";

const PROJECT = "Projet dictionnaire";

test("Dictionnaire hors ligne: synonymes, rimes, definitions et clic droit", async () => {
  test.setTimeout(180000);
  const launched = await launchApp(novelConfig(PROJECT, "Chapitre 1", ["La maison dort."]));
  try {
    const page = launched.page;
    await openProject(page, PROJECT);
    const panel = page.locator(".dico-panel");
    const input = panel.locator(".dico-form input");
    const results = panel.locator(".dico-results");
    const tab = (name: string) => panel.locator(".dico-tabs").getByRole("button", { name, exact: true });
    const search = async (value: string): Promise<void> => {
      await input.fill(value);
      await input.press("Enter");
    };

    await page.locator(".toolbar-dico-btn").click();
    await expect(panel).toBeVisible();

    await search("maison");
    await expect(results).toContainText("Synonymes de maison", { timeout: 60000 });

    // Les vrais synonymes d abord, les mots eloignes a part, aucun mot perdu.
    await search("peur");
    await expect(results).toContainText("Synonymes de peur");
    const groupes = await results.locator(":scope > div").evaluateAll((list) => list.map((group) => ({
      titre: group.querySelector("h5")?.textContent ?? "",
      mots: Array.from(group.querySelectorAll(".dico-words button")).map((button) => button.textContent ?? "")
    })));
    console.log(JSON.stringify(groupes));
    expect(groupes.map((groupe) => groupe.titre)).toEqual(["Synonymes de peur", "Antonymes de peur", "Plus \u00e9loign\u00e9s, rares ou familiers"]);
    for (const mot of ["effroi", "frayeur", "terreur", "angoisse", "crainte"]) expect(groupes[0].mots).toContain(mot);
    for (const mot of ["haine", "chantage", "menace", "jetons", "chienne", "foies"]) expect(groupes[2].mots).toContain(mot);
    expect(groupes[0].mots.length + groupes[2].mots.length).toBe(57);

    await tab("Rimes").click();
    await search("nuit");
    await expect(results.getByRole("button", { name: "minuit", exact: true })).toBeVisible({ timeout: 60000 });
    await search("c\u0153ur");
    await expect(results.locator(".dico-words button").first()).toBeVisible({ timeout: 60000 });

    await tab("Par d\u00e9finition").click();
    await search("peur vide");
    await expect(results).toContainText("vertige", { timeout: 60000 });
    await search("eau sal\u00e9");
    await expect(results.locator(".dico-link").first()).toBeVisible({ timeout: 60000 });

    await panel.locator(".dico-close").click();
    await expect(panel).toHaveCount(0);

    // Meme appel que l entree du menu du clic droit, sur un mot selectionne.
    await page.evaluate(() => {
      const text = document.querySelector("#editor p")?.firstChild;
      if (!text) throw new Error("paragraphe absent");
      const range = document.createRange();
      range.setStart(text, 3);
      range.setEnd(text, 9);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      (window as unknown as { __scriptoriumDico: () => void }).__scriptoriumDico();
    });
    await expect(panel).toBeVisible();
    await expect(input).toHaveValue("maison");
  } finally {
    await launched.close();
  }
});
