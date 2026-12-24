// Alertes de coherence des fiches evolutives.
import { expect, test } from "@playwright/test";
import { wbAlerts } from "../../src/shared/wb-alerts";
import { sanitizeProjectData } from "../../src/shared/sanitize";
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

test("alertes ignorees : conservees a la relecture du projet", () => {
  const cleaned = sanitizeProjectData({ wbFormat: 2, world: {}, chapters: {}, wbIgnoredAlerts: ["a|b", "a|b", 4] }) as unknown as { wbIgnoredAlerts?: string[] };
  expect(cleaned.wbIgnoredAlerts).toEqual(["a|b"]);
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
    await view.locator(".wb-alerts-ignore").click();
    await expect(view.locator(".wb-alerts-ignore")).toHaveCount(0);
    await expect(view.locator(".wb-alerts summary")).toContainText("(1 ");
    await view.locator(".wb-alerts-restore").click();
    await expect(view.locator(".wb-alerts-ignore")).toHaveCount(1);
  } finally {
    await app.close();
  }
});

test("alertes : mort cite plus tard dans le texte", () => {
  const order = ["Chapitre 1", "Chapitre 2", "Chapitre 3"];
  const alerts = wbAlerts({ a: { states: STATES.slice(0, 1) } }, order, () => ["Chapitre 1", "Chapitre 3"]);
  expect(alerts.map((alert) => alert.kind + " " + alert.at)).toEqual(["mentioned-after-death Chapitre 3"]);
});

test("alerte affichee quand le texte cite un mort", async () => {
  const config = novelConfig(NAME, "Chapitre 1", ["Il etait une fois."]);
  const project = (config.projects as Record<string, Record<string, unknown>>)[NAME];
  if (!project) throw new Error("projet absent");
  (project.chapters as Record<string, string>)["Chapitre 2"] = "<p>Alice revient.</p>";
  project.wbFormat = 2;
  project.world = { item_e2e_a: { id: "item_e2e_a", name: "Alice", wbType: "character", content: {}, folderId: null, tags: [], aliases: [], states: STATES.slice(0, 1), createdAt: STAMP, updatedAt: STAMP } };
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
    await expect(view.locator(".wb-alerts li")).toContainText("Chapitre 2");
  } finally {
    await app.close();
  }
});

test("alertes : dates, age et frise", () => {
  const event = (id: string, dateLabel: string) => ({ id, title: id, dateLabel, itemIds: ["a"] });
  const run = (content: Record<string, string>, events = [event("avant", "An 1390"), event("apres", "3 mai 1500"), event("flou", "1390 ou 1500")]) =>
    wbAlerts({ a: { content } }, [], undefined, events).map((alert) => alert.kind);
  expect(run({ birthdate: "12 mars 1400", deathdate: "1450", age: "80 ans" })).toEqual(["age-too-high", "event-before-birth", "event-after-death"]);
  expect(run({ birthdate: "1400", deathdate: "1450", age: "30" }, [])).toEqual([]);
  expect(run({ birthdate: "1450", deathdate: "1400" }, [])).toEqual(["death-before-birth"]);
  expect(run({ birthdate: "vers la fin de l hiver", deathdate: "1400" }, [])).toEqual([]);
});

test("alerte de dates affichee dans l atelier", async () => {
  const config = novelConfig(NAME, "Chapitre 1", ["Il etait une fois."]);
  const project = (config.projects as Record<string, Record<string, unknown>>)[NAME];
  if (!project) throw new Error("projet absent");
  project.wbFormat = 2;
  project.world = { item_e2e_a: { id: "item_e2e_a", name: "Alice", wbType: "character", content: { birthdate: "1450", deathdate: "1400" }, folderId: null, tags: [], aliases: [], createdAt: STAMP, updatedAt: STAMP } };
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
    await expect(view.locator(".wb-alerts li")).toContainText("1450");
  } finally {
    await app.close();
  }
});
