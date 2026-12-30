// Modele de fiche repris d un autre projet, puis rubrique deplacee a la souris.
import { expect, test } from "@playwright/test";
import { launchApp, readConfig } from "./app";
import { novelConfig, openProject } from "./projet";

const NAME = "Projet neuf";
const OTHER = "Projet ancien";

test("modele : reprendre un type d un autre projet et deplacer une rubrique", async () => {
  const config = novelConfig(NAME, "Chapitre 1", ["Texte."]);
  const projects = config.projects as Record<string, Record<string, unknown>>;
  Object.assign(projects, novelConfig(OTHER, "Chapitre 1", ["Texte."]).projects);
  Object.assign(projects[OTHER], {
    wbFormat: 2,
    wbCategories: {
      dragon: {
        label: "Dragon", icon: "D", color: "#123456",
 fields: [
   { key: "souffle", label: "Souffle", type: "text" },
   { key: "tresor", label: "Tresor", type: "textarea" },
   { key: "maitre", label: "Maitre", type: "reference", referenceCategory: "absent" }
        ]
      }
    }
  });
  const app = await launchApp(config);
  try {
    const page = app.page;
    await openProject(page, NAME);
    await page.getByRole("button", { name: "Ajouter \u00e9l\u00e9ment" }).first().click();
    await page.getByText("Nouveau type").click();
    await page.locator('.modal .ui-select-btn[aria-label^="Partir"]').click();
    await page.locator(".ui-select-option").filter({ hasText: "Dragon" }).filter({ hasText: OTHER }).click();
    const labels = page.locator(".custom-type-field-label:not(.custom-type-field-section)");
    const values = () => labels.evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value));
    await expect.poll(values).toEqual(["Souffle", "Tresor", "Maitre"]);

    const grips = page.locator(".custom-type-grip");
    const transfer = await page.evaluateHandle(() => new DataTransfer());
    await grips.nth(2).dispatchEvent("dragstart", { dataTransfer: transfer });
    await expect(page.locator(".custom-type-fields-list .is-dragging")).toHaveCount(1);
    await page.locator(".custom-type-field-row").first().dispatchEvent("dragover", { dataTransfer: transfer });
    await page.locator(".custom-type-field-row").first().dispatchEvent("drop", { dataTransfer: transfer });
    await expect.poll(values).toEqual(["Maitre", "Souffle", "Tresor"]);
    await expect(page.locator(".custom-type-fields-list .is-dragging")).toHaveCount(0);

    await page.locator(".modal-buttons button").last().click();
    await expect.poll(() => {
      const root = readConfig(app.dataDir) as { projects: Record<string, { wbCategories?: Record<string, { label: string; fields: { label: string }[] }> }> };
      const found = Object.values(root.projects[NAME].wbCategories ?? {}).find((entry) => entry.label === "Dragon");
      return found?.fields.map((field) => field.label);
    }).toEqual(["Maitre", "Souffle", "Tresor"]);
  } finally {
    await app.close();
  }
});
