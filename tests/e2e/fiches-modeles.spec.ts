// tests/e2e/fiches-modeles.spec.ts
// Parties des fiches, fiche detaillee, fiches de base modifiables, modeles.
import { expect, test } from "@playwright/test";
import { launchApp, readConfig } from "./app";
import { novelConfigChapters } from "./projet";

test("fiche de base modifiable, fiche detaillee et modele Plante", async () => {
  const name = "Essai modeles";
  // Projet d avant la 1.11 : fiche Personnage sans parties ni nouvelles rubriques.
  const old = {
    wbCategories: { character: { label: "", icon: "x", color: "#ef4444", builtin: "character", fields: [{ key: "physical", label: "", type: "textarea" }, { key: "notes", label: "", type: "textarea" }] } },
    world: { Ana: { id: "Ana", name: "Ana", wbType: "character", content: { physical: "Grande", voice: "Grave" } } }
  };
  const app = await launchApp(novelConfigChapters(name, [["Chapitre 1", ["Ana marche."]]], old));
  try {
    const page = app.page;
    const card = page.locator('#projectsList [role="button"][aria-label="' + name + '"]');
    await expect(card).toBeVisible({ timeout: 90000 });
    await page.evaluate(() => window.localStorage.setItem("scriptorium.whatsNew.lastSeenVersion", "999.0.0"));
    await page.reload();
    await card.focus();
    await card.press("Enter");
    await expect(page.locator("#editor p").first()).toBeVisible({ timeout: 60000 });

    const openMenu = async (): Promise<void> => {
      await page.locator("#btnNewCustomWbType").waitFor({ state: "attached" });
      if (!(await page.locator("#btnNewCustomWbType").isVisible())) await page.locator('#wbMenu').locator('xpath=preceding-sibling::button[1]').click();
    };
    await openMenu();
    const builtin = page.locator(".wb-menu-item-builtin").first();
    await builtin.hover();
    await builtin.locator(".wb-menu-item-actions button").click();

    const rows = page.locator(".custom-type-field-row");
    await expect(rows.nth(20)).toBeVisible();
    const before = await rows.count();
    expect(before).toBeGreaterThan(20);
    await page.locator('[data-action="detailed"]').click();
    expect(await rows.count()).toBeGreaterThan(80);
    // Retrait d une rubrique : elle ne doit pas revenir.
    const voice = await rows.evaluateAll((list) => list.findIndex((row) => (row.querySelector("input") as HTMLInputElement).value === "Voix"));
    await rows.nth(voice).locator(".btn-remove-field").click();
    await page.getByRole("button", { name: "Enregistrer", exact: true }).click();

    const fields = async (): Promise<{ key: string; label: string; section?: string }[]> => {
      const config = readConfig(app.dataDir) as { projects: Record<string, { wbCategories: { character: { fields: { key: string; label: string; section?: string }[] } } }> };
      return config.projects[name].wbCategories.character.fields;
    };
    await expect.poll(async () => (await fields()).length, { timeout: 15000 }).toBeGreaterThan(80);
    const saved = await fields();
    expect(saved.some((field) => field.key === "voice")).toBe(false);
    expect(saved.find((field) => field.key === "physical")).toMatchObject({ label: "", section: "physical" });
    expect(saved.find((field) => field.key === "hair")?.section).toBe("physical");

    // Le texte de la rubrique retiree reste enregistre.
    const kept = readConfig(app.dataDir) as { projects: Record<string, { world: Record<string, { name: string; content: Record<string, string> }> }> };
    expect(Object.values(kept.projects[name].world).find((item) => item.name === "Ana")?.content.voice).toBe("Grave");

    // La fiche existante garde son texte, affiche les parties, sans la rubrique retiree.
    await page.locator('#wbSectionBody').getByText("Ana", { exact: true }).click();
    await expect(page.locator("[id^=wbField_physical]")).toHaveValue("Grande");
    await expect(page.locator(".wb-sheet-part-title").first()).toHaveText(/Identit/i);
    await expect(page.locator("[id^=wbField_voice]")).toHaveCount(0);
    // Mode lecture : seules les rubriques remplies restent.
    await page.locator("[id^=wbReadModeBtn]").click();
    await expect(page.locator("[id^=wbFormFields] .wb-form-group")).toHaveCount(1);

    // Nouveau type a partir du modele Plante.
    await openMenu();
    await page.locator("#btnNewCustomWbType").click();
    await page.getByRole("button", { name: /Partir d.un mod/ }).or(page.getByRole("combobox", { name: /Partir d.un mod/ })).first().click();
    await page.getByRole("option", { name: /Plante/ }).click();
    expect(await rows.count()).toBeGreaterThan(20);
    await page.getByRole("button", { name: "Créer", exact: true }).click();
    await expect.poll(() => {
      const config = readConfig(app.dataDir) as { projects: Record<string, { wbCategories: Record<string, { fields: unknown[] }> }> };
      return Object.keys(config.projects[name].wbCategories).some((slug) => slug.startsWith("custom_plante"));
    }, { timeout: 15000 }).toBe(true);
  } finally {
    await app.close();
  }
});
