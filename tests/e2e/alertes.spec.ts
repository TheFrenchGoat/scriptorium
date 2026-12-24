// Alertes de coherence des fiches evolutives.
import { expect, test } from "@playwright/test";
import { wbAlerts } from "../../src/shared/wb-alerts";
import { launchApp } from "./app";
import { novelConfig, openProject } from "./projet";

const NAME = "Essai alertes";
const STAMP = "2026-01-01T00:00:00.000Z";
const STATES = [
  { id: "s1", at: "Chapitre 1", field: "@death", value: "" },
  { id: "s2", at: "Chapitre 2", field: "@place", value: "lieu_a" },
  { id: "s3", at: "Chapitre 2", field: "@place", value: "lieu_b" }
];

test("alertes : mort puis changement, deux lieux au meme moment", () => {
  const order = ["Chapitre 1", "Chapitre 2"];
  expect(wbAlerts({ a: { states: STATES } }, order).map((alert) => alert.kind)).toEqual(["after-death", "two-places"]);
  expect(wbAlerts({ a: { states: STATES.slice(0, 1) } }, order)).toEqual([]);
});

test("alertes affichees dans les fiches de l atelier", async () => {
  const config = novelConfig(NAME, "Chapitre 1", ["Il etait une fois."]);
  const project = (config.projects as Record<string, Record<string, unknown>>)[NAME];
  if (!project) throw new Error("projet absent");
  (project.chapters as Record<string, string>)["Chapitre 2"] = "<p>Suite.</p>";
  project.wbFormat = 2;
  project.world = { item_e2e_a: { id: "item_e2e_a", name: "Alice", wbType: "character", content: {}, folderId: null, tags: [], aliases: [], states: STATES.slice(0, 2), createdAt: STAMP, updatedAt: STAMP } };
  const app = await launchApp(config);
  try {
    const page = app.page;
    await openProject(page, NAME);
    const view = page.locator(".wb-cards-overlay");
    await expect(async () => {
      await page.evaluate(() => window.dispatchEvent(new CustomEvent("scriptorium:wb-workspace", { detail: { action: "open", tab: "cards" } })));
      await expect(view).toBeVisible({ timeout: 1000 });
    }).toPass();
    await view.locator(".wb-alerts summary").click();
    await expect(view.locator(".wb-alerts li")).toHaveCount(1);
    await expect(view.locator(".wb-alerts li")).toContainText("Alice");
  } finally {
    await app.close();
  }
});
