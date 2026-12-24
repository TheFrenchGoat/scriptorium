// Fiches evolutives (1.8).
import { test, expect } from "@playwright/test";
import { launchApp, readConfig } from "./app";
import { novelConfigChapters, openProject } from "./projet";
import { cleanWbStates, renameWbStateChapter, wbStateAt } from "../../src/shared/wb-states";

const NAME = "Evolution";
const STAMP = "2026-01-01T00:00:00.000Z";

test("changements : nettoyage, moment du livre, chapitre renomme", async () => {
  const states = cleanWbStates([{ id: "a", at: "Un", field: "@state", value: "x" }, { id: "b", at: "Deux", field: "@state", value: "y" }, { id: "a", at: "Un", field: "@side", value: "z" }, null]) ?? [];
  expect(states.length).toBe(2);
  expect(wbStateAt(states, ["Un", "Deux"], "Un").map((s) => s.value)).toEqual(["x"]);
  expect(wbStateAt(states, ["Un", "Deux"], "Deux").map((s) => s.value)).toEqual(["y"]);
  const world = { alice: { states } };
  renameWbStateChapter(world, "Un", "Premier");
  expect(world.alice.states.map((s) => s.at)).toEqual(["Premier", "Deux"]);
});

test("fiche : une liste dans l ordre du livre, ajout puis correction", async () => {
  const config = novelConfigChapters(NAME, [["Chapitre 1", ["Debut."]], ["Chapitre 2", ["Suite."]]], {
    wbFormat: 2,
    world: {
      item_alice: {
        id: "item_alice", name: "Alice", wbType: "character", content: {}, folderId: null, tags: [], aliases: [], createdAt: STAMP, updatedAt: STAMP,
        states: [{ id: "s1", at: "Chapitre 1", field: "@state", value: "blessee" }, { id: "s2", at: "Chapitre 2", field: "@death", value: "chute" }]
      }
    }
  });
  const app = await launchApp(config);
  try {
    const page = app.page;
    await openProject(page, NAME);
    await page.locator("#sectionWorld .wb-side-panel-item").first().click();
    await page.locator("#sectionWorld [data-sheet-tab=history]").click();
    const box = page.locator("#sectionWorld .wb-states");
    await expect(box.locator(".wb-state-group.is-here")).toContainText("blessee");
    await expect(box.locator(".wb-state-group.is-later")).toContainText("chute");
    const stored = (): string => {
      const read = readConfig(app.dataDir) as { projects?: Record<string, { world?: Record<string, { states?: { value: string }[] }> }> } | null;
      return (read?.projects?.[NAME]?.world?.item_alice?.states ?? []).map((s) => s.value).join(",");
    };
    await box.locator(".wb-state-open").click();
    await box.locator(".wb-state-value").fill("fatiguee");
    await box.locator(".wb-state-add").click();
    await expect.poll(stored, { timeout: 15000 }).toBe("blessee,chute,fatiguee");
    await box.locator(".wb-state-entry").filter({ hasText: "fatiguee" }).locator(".wb-state-edit").click();
    await box.locator(".wb-state-value").fill("reposee");
    await box.locator(".wb-state-add").click();
    await expect(box.locator(".wb-state-list")).toContainText("reposee");
    await expect.poll(stored, { timeout: 15000 }).toBe("blessee,chute,reposee");
  } finally {
    await app.close();
  }
});
